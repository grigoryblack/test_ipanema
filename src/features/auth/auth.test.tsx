// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "@/shared/lib/query-client";
import { Toaster } from "@/shared/ui/toast";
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

it("показывает ошибку кода в закрываемом уведомлении", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ error: "Неверный код" }, { status: 400 }),
    ),
  );

  render(
    <QueryClientProvider client={createQueryClient()}>
      <Auth done={vi.fn()} />

      <Toaster />
    </QueryClientProvider>,
  );

  fireEvent.change(screen.getByLabelText("Номер телефона"), {
    target: { value: "89991234567" },
  });
  fireEvent.change(screen.getByLabelText("Код подтверждения"), {
    target: { value: "1111" },
  });
  fireEvent.click(screen.getByText("Продолжить"));

  const dialog = await screen.findByRole("alertdialog", { hidden: true });

  expect(dialog.textContent).toContain("Неверный код");
  expect(dialog.closest("form")).toBeNull();
  fireEvent.click(screen.getByLabelText("Закрыть уведомление"));

  await waitFor(() =>
    expect(screen.queryByRole("alertdialog", { hidden: true })).toBeNull(),
  );
});
