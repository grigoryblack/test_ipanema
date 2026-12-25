import { TRANSLITERATION } from "./editor.constants";
import { DEFAULT_INTERVAL } from "@/shared/booking.constants";
import type { Settings } from "@/shared/booking.types";

/** Транслитерирует название для публичной ссылки. */
export const slugify = (name: string) =>
  [...name.toLowerCase()]
    .map((c) => TRANSLITERATION.get(c) ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");

/** Создаёт редактируемую рабочую неделю. */
export const defaults = (): Settings => ({
  name: "",
  slug: crypto.getRandomValues(new Uint32Array(1))[0].toString(36),
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  days: 30,
  lead: 0,
  schedule: Object.fromEntries(
    [1, 2, 3, 4, 5].map((i) => [i, [DEFAULT_INTERVAL]]),
  ),
});
