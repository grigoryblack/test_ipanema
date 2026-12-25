import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { phone, settings } from "../fixtures";

/** Проходит публичную форму с тестовым кодом. */
const register = async (page: Page) => {
  await page.getByLabel("Номер телефона").fill(phone());
  await page.getByLabel("Код подтверждения").fill("0000");
  await page.getByText("Продолжить").click();
  await page.getByLabel("Имя и фамилия").fill("Мария Тест");
  await page.getByText("Создать аккаунт").click();
};

test("создание бизнеса и получение ссылки", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Номер телефона").fill(phone());
  await page.getByLabel("Код подтверждения").fill("9999");
  await page.getByText("Продолжить").click();
  await expect(
    page.locator('[data-slot="toast"]').filter({ hasText: "Неверный код" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  await register(page);
  await page.getByLabel(/Название бизнеса/).fill("Йога " + Date.now());
  await page.getByLabel("Начало").first().fill("09:30");
  await page.getByLabel("Конец").first().fill("12:00");
  await page.getByLabel("Формат").first().selectOption({ label: "Групповой" });
  await page.getByLabel("Вместимость").fill("3");
  await page.getByText("Сохранить расписание").click();
  await expect(page.locator('a[href^="/book/yoga-"]')).toBeVisible();
});
test("вход после выбора времени, конфликт и отмена", async ({
  request,
  page,
}) => {
  await request.post("/api/login", {
    data: { phone: phone(), name: "Иван Тест", code: "0000" },
  });
  for (const capacity of [1, 2]) {
    const business = settings(capacity);

    expect(
      (await request.post("/api/businesses", { data: business })).ok(),
    ).toBeTruthy();
    await page.goto("/book/" + business.slug);
    await page.locator(".slots button").first().click();
    if (capacity === 1) await register(page);

    await page.getByText("Подтвердить запись").click();
    if (capacity === 2) {
      await expect(
        page.getByRole("alert").filter({ hasText: "другом бизнесе" }),
      ).toBeVisible();
      await page.getByText("Всё равно записаться", { exact: true }).click();
    }

    await expect(page.getByRole("button", { name: "Отменить" })).toHaveCount(
      capacity,
    );
  }
  await page.reload();
  await expect(page.getByRole("button", { name: "Отменить" })).toHaveCount(2);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Отменить" }).first().click();
  await expect(page.getByRole("button", { name: "Отменить" })).toHaveCount(1);
});

test("защита кабинета, сохранение сессии и выход", async ({ page }) => {
  await page.goto("/main");
  await expect(page).toHaveURL(/\/login$/);
  await register(page);
  await expect(page).toHaveURL(/\/main$/);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Личный кабинет" }),
  ).toBeVisible();
  await page.goto("/login");
  await expect(page).toHaveURL(/\/main$/);
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/main");
  await expect(page).toHaveURL(/\/login$/);
});

test("смена клиента сохраняет выбранное время и разделяет кабинеты", async ({
  page,
}) => {
  await page.goto("/login");
  await register(page);

  const business = settings(1);

  await expect(page).toHaveURL(/\/main$/);
  await page.request.post("/api/businesses", { data: business });
  await page.reload();
  await page.getByRole("button", { name: "Мои записи" }).click();
  await page.getByRole("button", { name: "Записаться", exact: true }).click();
  await page.getByRole("button", { name: business.name, exact: true }).click();
  await page.locator(".slots button").first().click();
  await page.getByText("Выйти и сменить аккаунт").click();
  await register(page);
  await page.getByText("Подтвердить запись").click();
  await expect(page.getByRole("button", { name: "Отменить" })).toHaveCount(1);

  const account = await (await page.request.get("/api/account")).json();

  expect(account.businesses).toHaveLength(0);
  expect(account.visits[0].slug).toBe(business.slug);
});
