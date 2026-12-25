import { z } from "zod";
import {
  account,
  calendar,
  current,
} from "@/server/modules/bookings/bookings.repository";
import {
  login,
  logout,
  save,
  book,
  cancel,
  reject,
} from "@/server/modules/bookings/bookings.service";

/** Преобразует исключение в JSON-ответ API. */
const failure = (e: unknown) => {
  if (e instanceof Response) return e;

  if (e instanceof z.ZodError || e instanceof SyntaxError)
    return Response.json(
      {
        error:
          e instanceof z.ZodError ? e.issues[0].message : "Некорректный JSON",
      },
      { status: 400 },
    );

  if (e instanceof Error && "code" in e && e.code === "P2002")
    return Response.json({ error: "Ссылка уже занята" }, { status: 409 });

  console.error(e instanceof Error ? e.name : "API error");

  return Response.json({ error: "Ошибка сервера" }, { status: 500 });
};

/** Получает кабинет или публичные слоты. */
export const GET = async (request: Request) => {
  try {
    const url = new URL(request.url);

    if (url.pathname === "/api/account")
      return Response.json(await account());

    if (url.pathname === "/api/calendar") {
      const result = await calendar(url.searchParams.get("slug") ?? "");

      if (result) return Response.json(result);
    }

    return Response.json({ error: "Не найдено" }, { status: 404 });
  } catch (e) {
    return failure(e);
  }
};

/** Единая проверка доступа и обработка ошибок мутаций. */
export const POST = async (request: Request) => {
  try {
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return reject("Требуется JSON", 415);

    const path = new URL(request.url).pathname;

    const input = await request.json();

    if (path === "/api/login") return Response.json(await login(input));

    if (path === "/api/logout") return Response.json(await logout());

    const user = await current();

    if (!user) return reject("Войдите заново", 401);

    if (path === "/api/businesses")
      return Response.json(await save(user.id, input));

    if (path === "/api/bookings")
      return Response.json(await book(user.id, input), { status: 201 });

    if (path === "/api/cancel")
      return Response.json(
        await cancel(
          user.id,
          z.object({ id: z.string().uuid() }).parse(input).id,
        ),
      );

    return reject("Не найдено", 404);
  } catch (e) {
    return failure(e);
  }
};
