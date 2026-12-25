export const HOUR = 3600000;

export const DAY = 24 * HOUR;

export const WEEK = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export const DEFAULT_INTERVAL = { from: "09:00", to: "18:00", capacity: 1 };

export const TEST_CODE = "0000";

/** Код ошибки, требующей явного подтверждения пересечения записей. */
export const OVERLAP_CODE = "OVERLAP";

/** Глубина истории записей в кабинете. */
export const HISTORY = 30 * DAY;
