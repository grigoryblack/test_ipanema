// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Auth } from "./auth";
import { phoneMask } from "./auth.utils";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("нормализует ввод телефона", () =>
  expect(phoneMask("89991234567")).toBe("+7 (999) 123-45-67"));

it("после проверки нового номера запрашивает имя", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ needsName: true })),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Auth done={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("Номер телефона"), {
    target: { value: "89991234567" },
  });
  fireEvent.change(screen.getByLabelText("Код подтверждения"), {
    target: { value: "0000" },
  });
  fireEvent.click(screen.getByText("Продолжить"));
  expect(await screen.findByLabelText("Имя и фамилия")).toBeTruthy();
});
