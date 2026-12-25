import { afterEach, expect, it, vi } from "vitest";
import { createServer } from "node:http";
import { writeFile } from "node:fs/promises";
import { Readable } from "node:stream";

vi.mock("node:http", () => ({
  createServer: vi.fn(() => ({ listen: vi.fn() })),
}));
vi.mock("node:fs/promises", () => ({ writeFile: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.resetModules();
});

it.each([true, false])(
  "приём webhook в режиме WEBHOOK_DEMO=%s",
  async (demo) => {
    vi.stubEnv("WEBHOOK_DEMO", String(demo));

    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    await import("../../infra/webhook.mjs");

    const server = vi.mocked(createServer);

    expect(server.mock.results[0].value.listen).toHaveBeenCalledWith(
      4010,
      demo ? "127.0.0.1" : "0.0.0.0",
    );

    const receive = server.mock.calls[0][0] as unknown as (
      req: Readable,
      res: object,
    ) => Promise<void>;

    const id = crypto.randomUUID();

    const body = JSON.stringify({ id, client: "Тестовый клиент" });

    const request = Object.assign(Readable.from([body]), {
      method: "POST",
      url: "/events",
    });

    const response = { writeHead: vi.fn().mockReturnThis(), end: vi.fn() };

    await receive(request, response);

    expect(response.writeHead).toHaveBeenCalledWith(204);
    expect(log).toHaveBeenCalledWith("booking.created", id);
    expect(writeFile).toHaveBeenCalledTimes(demo ? 0 : 1);
  },
);
