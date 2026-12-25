import { z } from "zod";
import { minutes } from "./time.utils";

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** Вместимость 1 означает индивидуальную запись. */
const intervals = z
  .array(
    z.object({
      from: clock,
      to: clock,
      capacity: z.number().int().positive().max(2147483647),
    }),
  )
  .max(24)
  .refine(
    (items) =>
      [...items]
        .sort((a, b) => a.from.localeCompare(b.from))
        .every(
          ({ from, to }, i, all) =>
            minutes(to) - minutes(from) >= 60 && (!i || all[i - 1].to <= from),
        ),
    "Проверьте пересечения и длительность интервалов (от 60 минут)",
  );

export const businessSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().max(80),
  slug: z
    .string()
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Для ссылки используйте латиницу, цифры и дефис",
    )
    .max(80),
  zone: z
    .string()
    .refine(
      (zone) =>
        zone === "UTC" ||
        Intl.supportedValuesOf("timeZone").includes(zone) ||
        zone === "Asia/Yerevan" ||
        zone === "Europe/Kyiv",
      "Неизвестный часовой пояс",
    ),
  days: z.number().int().min(1).max(365),
  lead: z.number().int().min(0).max(10080),
  schedule: z.record(
    z.union([z.string().regex(/^[0-6]$/), z.iso.date()]),
    intervals,
  ),
});

export const loginSchema = z.object({
  phone: z.string().regex(/^\+7[3489]\d{9}$/, "Введите российский номер"),
  code: z.string(),
  name: z.string().trim().max(100).optional(),
});

export const bookSchema = z.object({
  slug: z.string(),
  start: z.iso.datetime(),
  confirm: z.boolean().optional(),
});
