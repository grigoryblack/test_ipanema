import { DAY, HOUR } from "./booking.constants";
import type { Settings } from "./booking.types";

/** Минуты от начала местного дня. */
export const minutes = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

const formats = new Map<string, Intl.DateTimeFormat>();

/** Локальная дата и время в сортируемом формате. */
export const local = (instant: number, zone: string) => {
  if (!formats.has(zone)) {
    formats.set(
      zone,
      new Intl.DateTimeFormat("sv-SE", {
        timeZone: zone,
        dateStyle: "short",
        timeStyle: "short",
      }),
    );
  }

  return formats.get(zone)!.format(instant);
};

/** Находит UTC для местного времени, пропуская несуществующий час при смене зоны. */
const utc = (date: string, m: number, zone: string) => {
  const wall = Date.parse(date) + m * 60000;

  let t = wall;

  for (let i = 0; i < 4; i++) {
    const diff = wall - Date.parse(local(t, zone).replace(" ", "T") + ":00Z");

    if (!diff) return t;

    t += diff;
  }

  return null;
};

/** Исключение даты, включая пустой день, заменяет недельный шаблон. */
export const daySlots = (b: Settings, date: string) => {
  const intervals =
    b.schedule[date] ?? b.schedule[new Date(date).getUTCDay()] ?? [];

  return intervals.flatMap(({ from, to, capacity }) => {
    const result = [];

    for (let m = minutes(from); m + 60 <= minutes(to); m += 60) {
      const start = utc(date, m, b.zone);

      if (start !== null) result.push({ start, capacity });
    }

    return result;
  });
};

/** Горизонт включает сегодняшний день в зоне бизнеса. */
export const availability = (
  b: Settings,
  starts: number[],
  now = Date.now(),
) => {
  const used = new Map<number, number>();

  for (const start of starts) used.set(start, (used.get(start) ?? 0) + 1);
  const first = Date.parse(local(now, b.zone).slice(0, 10));

  return Array.from({ length: b.days }, (_, i) =>
    daySlots(b, new Date(first + i * DAY).toISOString().slice(0, 10)),
  )
    .flat()
    .filter((s) => s.start > now && s.start >= now + b.lead * 60000)
    .map(({ start, capacity }) => ({
      start: new Date(start).toISOString(),
      capacity,
      left: capacity - (used.get(start) ?? 0),
    }))
    .filter((s) => s.left > 0)
    .sort((a, b) => a.start.localeCompare(b.start));
};

/** Проверяет сохранение времени и вместимости для действующих записей. */
export const conflicts = (b: Settings, starts: number[]) => {
  const counts = new Map<number, number>();

  for (const t of starts) counts.set(t, (counts.get(t) ?? 0) + 1);

  return [...counts]
    .filter(
      ([t, n]) =>
        (daySlots(b, local(t, b.zone).slice(0, 10)).find((s) => s.start === t)
          ?.capacity ?? 0) < n,
    )
    .map(([t]) => local(t, b.zone));
};

/** Соседние сеансы не пересекаются. */
export const overlaps = (a: number, b: number) => Math.abs(a - b) < HOUR;
