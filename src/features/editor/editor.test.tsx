// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Editor } from "./editor";
import { slugify } from "./editor.utils";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("формирует читаемую ссылку", () =>
  expect(slugify("  Йога & Массаж!")).toBe("yoga-massazh"));

it("создаёт неделю и меняет вместимость только первого интервала", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Editor done={vi.fn()} />
    </QueryClientProvider>,
  );
  expect(screen.getAllByLabelText("Формат")).toHaveLength(5);
  fireEvent.change(screen.getAllByLabelText("Формат")[0], {
    target: { value: "2" },
  });
  expect(screen.getAllByLabelText("Вместимость")).toHaveLength(1);
});
