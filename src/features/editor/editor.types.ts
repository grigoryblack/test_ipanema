import type { Business } from "@/shared/booking.types";

export type EditorProps = {
  business?: Business;
  done: (id: string) => Promise<void>;
};

export type DayProps = {
  day: string;
  items: Business["schedule"][string];
  change: (items: DayProps["items"]) => void;
};
