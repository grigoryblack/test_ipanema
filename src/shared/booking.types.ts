import type { z } from "zod";
import type { businessSchema } from "./booking.schema";

export type Settings = z.infer<typeof businessSchema>;
export type Business = Settings & { id: string };
export type Slot = { start: string; left: number; capacity: number };
export type Calendar = {
  name: string;
  slug: string;
  zone: string;
  slots: Slot[];
};
export type Visit = {
  id: string;
  start: string;
  name: string;
  slug: string;
  client?: string;
  phone?: string;
  delivered?: boolean;
};
export type Account = {
  name: string;
  businesses: Business[];
  visits: Visit[];
  incoming: Visit[];
};
