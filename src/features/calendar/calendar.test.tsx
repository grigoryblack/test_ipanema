// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PublicCalendar } from "./calendar";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("предупреждает о пересечении и допускает отказ от бронирования", async () => {
  const calendar = {
    name: "Календарь",
    slug: "test",
    zone: "UTC",
    slots: [{ start: "2031-01-01T12:00:00Z", capacity: 3, left: 2 }],
  };
  const fetcher = vi.fn(async (path: string) =>
    path.includes("bookings")
      ? Response.json(
          { error: "У вас уже есть запись", code: "OVERLAP" },
          { status: 409 },
        )
      : Response.json(calendar),
  );
  vi.stubGlobal("fetch", fetcher);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PublicCalendar
        calendar={calendar}
        initial={{ name: "Тест", businesses: [], incoming: [], visits: [] }}
        done={vi.fn()}
      />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByText("Мест 2 из 3"));
  fireEvent.click(screen.getByText("Подтвердить запись"));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "другом бизнесе",
  );
  fireEvent.click(screen.getByText("Отказаться"));
  expect(screen.queryByText("Подтвердить запись")).toBeNull();
  expect(
    fetcher.mock.calls.filter(([url]) => url.includes("bookings")),
  ).toHaveLength(1);
});
