import { it, expect, vi, afterAll, beforeAll } from "vitest";
import { Duplex } from "node:stream";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { save, book, cancel } from "./modules/bookings/bookings.service";
import { calendar } from "./modules/bookings/bookings.repository";

vi.mock("./database", () => ({
  get db() {
    return client;
  },
}));
const pg = new PGlite();

/** Подключает драйвер Prisma к изолированному PostgreSQL в памяти без TCP. */
const stream = () => {
  const pipe = new Duplex({
    read: () => undefined,
    write: (data, _, cb) => {
      if (data[0] === 88) {
        pipe.push(null);
        cb();
        pipe.destroy();

        return;
      }

      pg.execProtocolRaw(data).then((reply) => {
        if (reply.length) pipe.push(reply);

        cb();
      }, cb);
    },
  });

  return Object.assign(pipe, {
    ref: () => pipe,
    unref: () => pipe,
    setNoDelay: () => pipe,
    setKeepAlive: () => pipe,
    connect: () => queueMicrotask(() => pipe.emit("connect")),
  });
};

const client = new PrismaClient({
  adapter: new PrismaPg({
    max: 1,
    stream: stream,
    user: "postgres",
    database: "postgres",
  }),
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await client.$disconnect();
  await pg.close();
});
const send = vi.fn(async () => new Response(null, { status: 204 }));

beforeAll(async () => {
  vi.stubGlobal("fetch", send);
  await pg.exec(
    readFileSync("prisma/migrations/0001_initial/migration.sql", "utf8"),
  );
});
it("применяет миграцию, создаёт запись, защищает расписание и возвращает место", async () => {
  const user = await client.user.create({
    data: { phone: "+79991112233", name: "Анна Тест" },
  });

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const input = {
    name: "Test",
    slug: "test",
    zone: "UTC",
    days: 3,
    lead: 0,
    schedule: { [tomorrow]: [{ from: "12:00", to: "13:00", capacity: 1 }] },
  };

  const b = await save(user.id, input);

  const request = { slug: b.slug, start: tomorrow + "T12:00:00.000Z" };

  const visit = await book(user.id, request);

  expect((await calendar("test"))?.slots).toHaveLength(0);
  await expect(book(user.id, request)).rejects.toMatchObject({ status: 409 });
  await expect(
    save(user.id, { ...input, id: b.id, schedule: {} }),
  ).rejects.toMatchObject({ status: 409 });
  expect(send).toHaveBeenCalledTimes(1);
  await cancel(user.id, visit.id);
  expect((await calendar("test"))?.slots).toHaveLength(1);
});
const cookies = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (key: string) => ({ value: cookies.get(key) }),
    set: (key: string, value: string) => cookies.set(key, value),
    delete: (key: string) => cookies.delete(key),
  }),
}));
import { GET, POST } from "@/app/api/[...path]/route";

/** Проходит через настоящий обработчик HTTP с тестовым хранилищем cookie. */
const post = (path: string, data: unknown) =>
  POST(
    new Request("http://slotly/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  );

it("проверяет права, группу, согласие на пересечение и отзыв сессии", async () => {
  const identity = { phone: "+79994445566", code: "0000" };

  expect((await post("login", { ...identity, code: "9999" })).status).toBe(400);
  expect(await (await post("login", identity)).json()).toEqual({
    needsName: true,
  });
  expect(
    (await post("login", { ...identity, name: "Василий Тест" })).status,
  ).toBe(200);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const input = {
    name: "Зал",
    slug: "hall",
    zone: "UTC",
    days: 3,
    lead: 0,
    schedule: { [tomorrow]: [{ from: "15:00", to: "16:00", capacity: 2 }] },
  };

  const first = await (await post("businesses", input)).json();

  await post("businesses", { ...input, slug: "second" });
  const visit = { slug: "hall", start: tomorrow + "T15:00:00.000Z" };

  const result = await post("bookings", visit);

  expect(result.status).toBe(201);
  const other = { ...visit, slug: "second" };

  expect(await (await post("bookings", other)).json()).toMatchObject({
    code: "OVERLAP",
  });
  expect((await post("bookings", { ...other, confirm: true })).status).toBe(
    201,
  );
  const cabinet = await (
    await GET(new Request("http://slotly/api/account"))
  ).json();

  expect(cabinet.visits).toHaveLength(2);
  await post("logout", {});
  expect((await post("bookings", visit)).status).toBe(401);
  await post("login", {
    ...identity,
    phone: "+79994445567",
    name: "Другой Клиент",
  });
  expect((await post("cancel", await result.json())).status).toBe(403);
  expect((await post("businesses", { ...input, id: first.id })).status).toBe(
    403,
  );
  expect((await post("bookings", visit)).status).toBe(201);
  const publicData = await (
    await GET(new Request("http://slotly/api/calendar?slug=hall"))
  ).json();

  expect(publicData.slots).toHaveLength(0);
});
