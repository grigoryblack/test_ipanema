import type { Account, Calendar } from "@/shared/booking.types";

export type Selection = { start: string; choose: (start: string) => void };

export type CalendarProps = {
  initial: Account | null;
  calendar: Calendar;
  done: () => Promise<unknown>;
};
