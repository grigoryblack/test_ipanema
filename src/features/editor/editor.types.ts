import type { Settings } from "@/shared/booking.types";

export type EditorProps = {
  business?: Settings;
  done: (id: string) => Promise<void>;
};

export type DayProps = {
  day: string;
  items: Settings["schedule"][string];
  change: (items: DayProps["items"]) => void;
};
