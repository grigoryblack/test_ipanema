import { it, expect } from "vitest";
import { businessSchema } from "@/shared/booking.schema";
import {
  availability,
  conflicts,
  daySlots,
  overlaps,
} from "@/shared/time.utils";

const interval = { from: "09:30", to: "13:00", capacity: 2 };

const business = {
  zone: "Europe/Moscow",
  slug: "test",
  name: "",
  days: 1,
  lead: 0,
  schedule: { "2030-01-01": [interval] },
};

const now = Date.parse("2030-01-01T06:00Z");

const first = now + 1800000;

it("отбрасывает неполный час и переводит время в UTC", () =>
  expect(
    availability(business, [], now).map((v) => v.start.slice(11, 16)),
  ).toEqual(["06:30", "07:30", "08:30"]));
it("исключение отменяет недельное расписание", () =>
  expect(
    daySlots(
      { ...business, schedule: { 2: [interval], "2030-01-01": [] } },
      "2030-01-01",
    ),
  ).toEqual([]));
it("не показывает заполненный слот", () =>
  expect(availability(business, [first, first], now)).toHaveLength(2));
it("учитывает срок до записи", () =>
  expect(availability({ ...business, lead: 31 }, [], now)).toHaveLength(2));
it("не допускает уменьшения вместимости", () =>
  expect(conflicts(business, [first, first, first])).toHaveLength(1));
it("не допускает пересечение интервалов", () =>
  expect(
    businessSchema.safeParse({
      ...business,
      schedule: { 1: [interval, interval] },
    }).success,
  ).toBe(false));
it("разрешает соседние слоты", () =>
  expect(overlaps(first, first + 3600000)).toBe(false));
it("пропускает отсутствующий час", () =>
  expect(
    daySlots(
      {
        ...business,
        zone: "Europe/Berlin",
        schedule: { 0: [{ ...interval, from: "02:00", to: "04:00" }] },
      },
      "2030-03-31",
    ),
  ).toHaveLength(1));
import { GET as spec } from "@/app/api/openapi/route";

it("собирает OpenAPI из схем", async () =>
  expect(Object.keys((await spec().json()).paths)).toHaveLength(7));
