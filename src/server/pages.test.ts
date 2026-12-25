import { expect, it, vi } from "vitest";
import Page from "@/app/page";
import LoginPage from "@/app/login/page";
import MainPage from "@/app/main/page";

const session = vi.hoisted(() => ({ active: false }));

vi.mock("@/views/screen", () => ({ Screen: () => null }));
vi.mock("@/server/modules/bookings/bookings.repository", () => ({
  current: async () => (session.active ? { id: "user" } : null),
  account: async () => (session.active ? { name: "Анна Тест" } : null),
}));

vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

it("гостю доступна только форма входа из двух страниц", async () => {
  session.active = false;

  await expect(Page()).rejects.toThrow("/login");
  await expect(MainPage()).rejects.toThrow("/login");
  expect((await LoginPage()).props.initial).toBeNull();
});

it("активная сессия открывает кабинет и пропускает форму входа", async () => {
  session.active = true;

  await expect(Page()).rejects.toThrow("/main");
  await expect(LoginPage()).rejects.toThrow("/main");
  expect((await MainPage()).props.initial.name).toBe("Анна Тест");
});
