import {
  NativeSelect,
  NativeSelectOption,
} from "@/shared/ui/native-select/native-select";
import { Label } from "@/shared/ui/label/label";
import { Card } from "@/shared/ui/card/card";
import { Button } from "@/shared/ui/button/button";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { create } from "zustand";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Calendar } from "@/shared/booking.types";
import type { Selection, CalendarProps } from "./calendar.types";
import { api } from "@/shared/lib/api";
import { Auth } from "@/features/auth";

/** Сохраняет выбор при появлении формы авторизации. */
const useSelection = create<Selection>((set) => ({
  start: "",
  choose: (start) => set({ start }),
}));

/** Публикует свободные сеансы в локальном времени посетителя. */
export const PublicCalendar = (props: CalendarProps) => {
  const { initial, calendar, done } = props;

  const router = useRouter();

  const { slug, zone, name } = calendar;

  const { start, choose } = useSelection();

  const [date, setDate] = useState("");

  const { data, refetch, error } = useQuery({
    queryKey: ["slots", slug],
    initialData: calendar,
    queryFn: () => api<Calendar>("calendar?slug=" + slug),
  });

  const switchAccount = useMutation({
    mutationFn: async () => {
      await api("logout", {});

      await done();
    },
  });

  const booking = useMutation({
    mutationFn: async (confirm: boolean) => {
      await api("bookings", { slug, start, confirm });
      choose("");
      router.push("/main?visits=1");
    },
    onError: () => void refetch(),
  });

  /** Группирует слоты один раз при получении календаря. */
  const groups = useMemo(() => {
    const format = new Intl.DateTimeFormat("ru", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    const grouped = new Map<string, Calendar["slots"]>();

    for (const slot of data.slots) {
      const day = format.format(new Date(slot.start));

      if (!grouped.has(day)) grouped.set(day, []);

      grouped.get(day)!.push(slot);
    }

    return grouped;
  }, [data.slots]);

  const dates = [...groups.keys()];

  const active = dates.includes(date) ? date : dates[0];

  const visible = groups.get(active) ?? [];

  const selected = visible.some((slot) => slot.start === start);

  const conflict = booking.error?.message === "OVERLAP";

  return (
    <Card className="card" suppressHydrationWarning>
      <h2>{name}</h2>

      <p suppressHydrationWarning>
        60 минут · Ваше время (
        {Intl.DateTimeFormat().resolvedOptions().timeZone}) · Бизнес ({zone})
      </p>

      {error && <p role="alert">Не удалось обновить расписание</p>}

      {!active ? (
        <p>Свободного времени пока нет</p>
      ) : (
        <>
          <Label className="grid gap-2 leading-snug">
            Дата
            <NativeSelect
              value={active}
              onChange={(e) => {
                setDate(e.target.value);
                choose("");
                booking.reset();
              }}
            >
              {dates.map((d) => (
                <NativeSelectOption key={d}>{d}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Label>

          <div className="slots">
            {visible.map((s) => (
              <Button
                variant={start === s.start ? "default" : "outline"}
                className="h-auto py-3"
                key={s.start}
                aria-pressed={start === s.start}
                onClick={() => {
                  choose(s.start);
                  booking.reset();
                }}
              >
                {new Date(s.start).toLocaleTimeString("ru", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}

                {s.capacity > 1 && (
                  <small className="text-current opacity-80">
                    Мест {s.left} из {s.capacity}
                  </small>
                )}
              </Button>
            ))}
          </div>
        </>
      )}

      {selected && initial && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>Запись на имя {initial.name}</p>

          <Button
            variant="outline"
            disabled={switchAccount.isPending || booking.isPending}
            onClick={() => {
              booking.reset();

              switchAccount.mutate();
            }}
          >
            Выйти и сменить аккаунт
          </Button>
        </div>
      )}

      {switchAccount.error && <p role="alert">{switchAccount.error.message}</p>}

      {selected && !initial && <Auth done={done} />}

      {booking.error && (
        <p role="alert">
          {conflict
            ? "У вас уже есть запись в другом бизнесе в это время. Записаться всё равно?"
            : booking.error.message}
        </p>
      )}

      {selected && initial && (
        <Button
          size="lg"
          variant="default"
          disabled={booking.isPending || switchAccount.isPending}
          onClick={() => booking.mutate(conflict)}
        >
          {conflict ? "Всё равно записаться" : "Подтвердить запись"}
        </Button>
      )}

      {selected && conflict && (
        <Button
          variant="outline"
          onClick={() => {
            choose("");
            booking.reset();
          }}
        >
          Отказаться
        </Button>
      )}
    </Card>
  );
};
