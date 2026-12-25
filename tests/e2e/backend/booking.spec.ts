import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { phone, settings } from "../fixtures";

/** Регистрирует нового пользователя в собственной сессии. */
const login = async (ctx: APIRequestContext) => {
  const result = await ctx.post("/api/login", {
    data: { phone: phone(), code: "0000", name: "Тест Клиент" },
  });

  expect(result.ok()).toBeTruthy();
};

test("проверка кода и сессии", async ({ request }) => {
  expect(
    (
      await request.post("/api/login", {
        data: { phone: phone(), code: "1234" },
      })
    ).status(),
  ).toBe(400);
  await login(request);
  await request.post("/api/logout", { data: {} });
  expect(
    (await request.post("/api/businesses", { data: settings(1) })).status(),
  ).toBe(401);
});
for (const capacity of [1, 2]) {
  test(
    "конкурентная запись, лимит " + capacity,
    async ({ request, playwright, baseURL }) => {
      await login(request);
      const business = settings(capacity);

      const saved = await request.post("/api/businesses", { data: business });

      expect(saved.ok()).toBeTruthy();
      const { id } = await saved.json();

      const customers = await Promise.all(
        Array.from({ length: 4 }, async () => {
          const ctx = await playwright.request.newContext({ baseURL });

          await login(ctx);

          return ctx;
        }),
      );

      try {
        const url = "/api/calendar?slug=" + business.slug;

        const { slots } = await (await request.get(url)).json();

        const data = { slug: business.slug, start: slots[0].start };

        const responses = await Promise.all(
          customers.map((ctx) => ctx.post("/api/bookings", { data })),
        );

        expect(responses.filter((r) => r.status() === 201)).toHaveLength(
          capacity,
        );
        expect(responses.filter((r) => r.status() === 409)).toHaveLength(
          4 - capacity,
        );
        const winner = responses.findIndex((r) => r.ok());

        const other = customers[responses.findIndex((r) => !r.ok())];

        const booking = await responses[winner].json();

        const { incoming } = await (await request.get("/api/account")).json();

        expect(incoming).toHaveLength(capacity);
        expect(incoming[0].delivered).toBe(true);
        expect(
          (await other.post("/api/cancel", { data: booking })).status(),
        ).toBe(403);
        expect(
          (
            await other.post("/api/businesses", { data: { ...business, id } })
          ).status(),
        ).toBe(403);
        expect(
          (
            await request.post("/api/businesses", {
              data: { ...business, id, schedule: {} },
            })
          ).status(),
        ).toBe(409);
        expect(
          (await customers[winner].post("/api/cancel", { data: booking })).ok(),
        ).toBeTruthy();
        expect(
          (
            await customers[winner].post("/api/cancel", { data: booking })
          ).status(),
        ).toBe(409);
        const repeat = await Promise.all(
          [1, 2].map(() => other.post("/api/bookings", { data })),
        );

        expect(repeat.map((r) => r.status()).sort()).toEqual([201, 409]);
      } finally {
        await Promise.all(customers.map((ctx) => ctx.dispose()));
      }
    },
  );
}

test("два владельца, часовые сеансы, кабинет и освобождение места", async ({
  request,
  playwright,
  baseURL,
}) => {
  await login(request);

  const owner = await playwright.request.newContext({ baseURL });

  const client = await playwright.request.newContext({ baseURL });

  try {
    await login(owner);
    await login(client);

    const one = settings(1);

    const day = Object.keys(one.schedule)[0];

    const two = {
      ...settings(2),
      name: "",
      schedule: {
        [day]: [{ from: "12:30", to: "15:00", capacity: 2 }],
      },
    };

    expect(
      (await request.post("/api/businesses", { data: one })).ok(),
    ).toBeTruthy();
    expect((await owner.post("/api/businesses", { data: one })).status()).toBe(
      409,
    );
    expect(
      (await owner.post("/api/businesses", { data: two })).ok(),
    ).toBeTruthy();

    const url = "/api/calendar?slug=" + two.slug;

    const starts = [day + "T12:30:00.000Z", day + "T13:30:00.000Z"];

    const { slots } = await (await client.get(url)).json();

    expect(slots).toEqual(
      starts.map((start) => ({ start, capacity: 2, left: 2 })),
    );

    const first = await client.post("/api/bookings", {
      data: { slug: one.slug, start: day + "T10:00:00.000Z" },
    });

    const second = await client.post("/api/bookings", {
      data: { slug: two.slug, start: starts[0] },
    });

    expect(first.status()).toBe(201);
    expect(second.status()).toBe(201);

    const { visits } = await (await client.get("/api/account")).json();

    expect(visits).toMatchObject([{ slug: one.slug }, { slug: two.slug }]);
    expect((await (await client.get(url)).json()).slots[0].left).toBe(1);

    const booking = await second.json();

    const { incoming } = await (await owner.get("/api/account")).json();

    expect(incoming).toMatchObject([{ id: booking.id, delivered: true }]);

    if (process.env.EVENT_DIR) {
      const event = JSON.parse(
        await readFile(
          join(process.env.EVENT_DIR, booking.id + ".json"),
          "utf8",
        ),
      );

      expect(event).toMatchObject({
        id: booking.id,
        slug: two.slug,
        start: starts[0],
        client: incoming[0].client,
        phone: incoming[0].phone,
      });
    }

    expect(
      (await client.post("/api/cancel", { data: booking })).ok(),
    ).toBeTruthy();
    expect((await (await client.get(url)).json()).slots[0].left).toBe(2);
    expect(
      (await (await client.get("/api/account")).json()).visits,
    ).toHaveLength(1);
  } finally {
    await owner.dispose();
    await client.dispose();
  }
});
