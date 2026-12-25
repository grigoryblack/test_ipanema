import { cookies } from "next/headers";
import { db } from "../../database";
import { availability } from "@/shared/time.utils";
import { businessSchema } from "@/shared/booking.schema";
import { HISTORY } from "@/shared/booking.constants";
import type { Account, Business, Calendar } from "@/shared/booking.types";
import type { Prisma } from "@/generated/prisma/client";
import type { Business as BusinessRow } from "@/generated/prisma/client";

/** Проверяет сохранённое расписание и собирает настройки без лишних полей строки. */
export const toSettings = (b: BusinessRow): Business => ({
  id: b.id,
  name: b.name,
  slug: b.slug,
  zone: b.zone,
  days: b.days,
  lead: b.lead,
  schedule: businessSchema.shape.schedule.parse(b.schedule),
});

/** Читает только непросроченную сессию. */
export const current = async () => {
  const id = (await cookies()).get("sid")?.value;

  if (!id) return null;

  return (
    await db.session.findFirst({
      where: { id, expires: { gt: new Date() } },
      include: { user: true },
    })
  )?.user;
};

/** Отделяет личные записи от заявок во всех своих бизнесах. */
export const account = async (): Promise<Account | null> => {
  const user = await current();

  if (!user) return null;

  const businesses = await db.business.findMany({
    where: { ownerId: user.id },
    orderBy: { name: "asc" },
  });

  const since = new Date(Date.now() - HISTORY);

  const rows = await db.booking.findMany({
    where: {
      active: true,
      start: { gte: since },
      OR: [{ userId: user.id }, { business: { ownerId: user.id } }],
    },
    include: { business: true, user: true },
  });

  const result: Account = {
    name: user.name,
    businesses: businesses.map(toSettings),
    visits: [],
    incoming: [],
  };

  const upcoming = rows
    .filter((r) => +r.start >= Date.now())
    .sort((a, b) => +a.start - +b.start);

  const past = rows
    .filter((r) => +r.start < Date.now())
    .sort((a, b) => +b.start - +a.start);

  for (const row of [...upcoming, ...past]) {
    const visit = {
      id: row.id,
      start: row.start.toISOString(),
      slug: row.business.slug,
      name: row.business.name || row.business.slug,
    };

    if (row.userId === user.id) result.visits.push(visit);

    if (row.business.ownerId === user.id)
      result.incoming.push({
        ...visit,
        client: row.user.name,
        phone: row.user.phone,
        delivered: row.delivered,
      });
  }

  return result;
};

/** Публичный календарь без персональных данных. */
export const calendar = async (slug: string): Promise<Calendar | null> => {
  const b = await db.business.findUnique({ where: { slug } });

  if (!b) return null;

  const rows = await db.booking.findMany({
    where: { businessId: b.id, active: true, start: { gte: new Date() } },
    select: { start: true },
  });

  return {
    name: b.name || slug,
    slug,
    zone: b.zone,
    slots: availability(toSettings(b), rows.map((r) => +r.start)),
  };
};

/** Сериализует запись и правки расписания в пределах одного бизнеса. */
export const lock = async (tx: Prisma.TransactionClient, id: string) => {
  await tx.$queryRaw`SELECT id FROM "Business" WHERE id=${id} FOR UPDATE`;
};
