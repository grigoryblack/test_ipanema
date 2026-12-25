// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StartBooking } from "./start-booking";
import { calendarSlug } from "./start-booking.utils";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("открывает выбор календаря даже без прошлых записей", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StartBooking
        user={{ name: "Иван Тест", visits: [], incoming: [], businesses: [] }}
      />
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getByText("Записаться"));

  expect(screen.getByLabelText(/Ссылка или код/)).toBeTruthy();
});

it("принимает ссылку и короткий код календаря", () => {
  expect(calendarSlug("http://localhost:8080/book/yoga-1")).toBe("yoga-1");
  expect(calendarSlug("yoga-1")).toBe("yoga-1");
  expect(calendarSlug("/main")).toBeUndefined();
});
