import { cookies } from "next/headers";
import { db } from "../../database";
import {
  bookSchema,
  businessSchema,
  loginSchema,
} from "@/shared/booking.schema";
import { DAY, HOUR, OVERLAP_CODE, TEST_CODE } from "@/shared/booking.constants";
import { availability, conflicts } from "@/shared/time.utils";
import { lock, toSettings } from "./bookings.repository";

/** Возвращает клиенту безопасное описание ошибки. */
export const reject = (error: string, status = 409, code?: string): never => {
  throw Response.json({ error, ...(code ? { code } : {}) }, { status });
};

/** Проверяет тестовый код, запрашивает имя только для нового номера. */
export const login = async (input: unknown) => {
  const { phone, code, name } = loginSchema.parse(input);

  if (code !== TEST_CODE) return reject("Неверный код", 400);

  let user = await db.user.findUnique({ where: { phone } });

  if (!user) {
    if (!name || !/^\S+\s+\S+/.test(name)) return { needsName: true };

    user = await db.user.upsert({
      where: { phone },
      create: { name, phone },
      update: {},
    });
  }

  const expires = new Date(Date.now() + 30 * DAY);

  const id = crypto.randomUUID();

  await db.session.deleteMany({ where: { expires: { lt: new Date() } } });

  await db.session.create({ data: { id, expires, userId: user.id } });
  (await cookies()).set("sid", id, {
    expires,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.SECURE_COOKIE === "true",
  });

  return { ok: true };
};

/** Завершает только текущую сессию. */
export const logout = async () => {
  const jar = await cookies();

  const id = jar.get("sid")?.value;

  if (id) await db.session.deleteMany({ where: { id } });

  jar.delete("sid");

  return { ok: true };
};

/** Защищает существующие записи при редактировании шаблона и исключений. */
export const save = async (ownerId: string, input: unknown) => {
  const { id, ...data } = businessSchema.parse(input);

  if (!id) return db.business.create({ data: { ...data, ownerId } });

  return db.$transaction(async (tx) => {
    await lock(tx, id);
    const b = await tx.business.findFirst({ where: { id, ownerId } });

    if (!b) return reject("Нет доступа", 403);

    const rows = await tx.booking.findMany({
      where: {
        businessId: id,
        active: true,
        start: { gt: new Date(Date.now() - HOUR) },
      },
    });

    const blocked = conflicts(
      data,
      rows.map((r) => +r.start),
    );

    if (blocked.length)
      return reject(
        "Сначала отмените записи в разделе «Клиенты» (время бизнеса) — " +
          blocked.join(", "),
      );

    return tx.business.update({ where: { id }, data });
  });
};

/** Проверяет доступность заново под блокировками, затем уведомляет получателя. */
export const book = async (userId: string, input: unknown) => {
  const { slug, start, confirm } = bookSchema.parse(input);

  const instant = new Date(start);

  const business = await db.business.findUnique({ where: { slug } });

  if (!business) return reject("Календарь не найден", 404);

  const row = await db.$transaction(async (tx) => {
    await lock(tx, business.id);
    await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
    const b = await tx.business.findFirst({ where: { slug, id: business.id } });

    if (!b) return reject("Ссылка изменилась");

    const busy = await tx.booking.findMany({
      where: {
        active: true,
        start: { gt: new Date(+instant - HOUR), lt: new Date(+instant + HOUR) },
        OR: [{ businessId: b.id }, { userId }],
      },
    });

    const own = busy.filter((r) => r.userId === userId);

    if (own.some((r) => r.businessId === b.id))
      return reject("Вы уже записаны на это время");

    const used = busy.filter((r) => r.businessId === b.id);

    if (
      !availability(toSettings(b), used.map((r) => +r.start)).some(
        (s) => s.start === instant.toISOString(),
      )
    )
      return reject("Время недоступно. Выберите другой сеанс");

    if (own.length && !confirm)
      return reject(
        "У вас уже есть запись в это время в другом бизнесе",
        409,
        OVERLAP_CODE,
      );

    return tx.booking.create({
      data: { businessId: b.id, start: instant, userId },
      include: { user: true },
    });
  });

  try {
    const response = await fetch(
      process.env.WEBHOOK_URL ?? "http://localhost:4010/events",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          slug,
          start,
          client: row.user.name,
          phone: row.user.phone,
        }),
        signal: AbortSignal.timeout(2500),
      },
    );

    if (response.ok)
      await db.booking.update({
        where: { id: row.id },
        data: { delivered: true },
      });
  } catch {
    console.warn("Webhook delivery failed", row.id);
  }

  return { id: row.id };
};

/** Освобождает место один раз до начала занятия. */
export const cancel = async (userId: string, id: string) =>
  db.$transaction(async (tx) => {
    const row = await tx.booking.findUnique({
      where: { id },
      include: { business: true },
    });

    if (!row || (row.userId !== userId && row.business.ownerId !== userId))
      return reject("Нет доступа", 403);

    await lock(tx, row.businessId);
    const result = await tx.booking.updateMany({
      where: { id, active: true, start: { gt: new Date() } },
      data: { active: false },
    });

    if (!result.count) return reject("Отмена недоступна");

    return { ok: true };
  });
