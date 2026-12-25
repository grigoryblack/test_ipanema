import { randomInt } from "node:crypto";

/** Уникальный тестовый номер для изолированного аккаунта. */
export const phone = () => "+7999" + randomInt(1000000, 10000000);

/** Завтрашний сеанс не зависит от дня недели запуска. */
export const settings = (capacity: number) => ({
  name: "Студия",
  slug: crypto.randomUUID(),
  zone: "UTC",
  lead: 0,
  days: 3,
  schedule: {
    [new Date(Date.now() + 86400000).toISOString().slice(0, 10)]: [
      { from: "10:00", to: "11:00", capacity },
    ],
  },
});
