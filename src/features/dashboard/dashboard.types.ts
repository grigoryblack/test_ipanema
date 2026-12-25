import type { Account, Visit } from "@/shared/booking.types";

export type ListProps = { visits: Visit[]; refresh: () => Promise<unknown> };

export type DashboardProps = { user: Account; done: () => Promise<unknown> };
