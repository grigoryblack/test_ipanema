import { z } from "zod";
import {
  bookSchema,
  businessSchema,
  loginSchema,
} from "@/shared/booking.schema";

/** Использует те же входные схемы, что и Route Handlers. */
const operation = (summary: string, schema?: z.ZodType, success = 200) => ({
  summary,
  ...(schema
    ? {
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: z.toJSONSchema(schema, { io: "input" }),
            },
          },
        },
      }
    : {}),
  responses: {
    [success]: { description: "Успешно" },
    400: { description: "Неверные данные" },
    401: { description: "Нужен вход" },
    403: { description: "Нет доступа" },
    409: { description: "Конфликт расписания, ссылки или записи" },
  },
});

/** Отдаёт контракт OpenAPI для встроенной документации. */
export const GET = () =>
  Response.json({
    openapi: "3.1.0",
    info: {
      title: "Slotly",
      version: "1.0.0",
      description:
        "Тестовый код 0000. При needsName повторите вход с именем и фамилией. Сессия передаётся в cookie.",
    },
    paths: {
      "/api/account": { get: operation("Кабинет пользователя") },
      "/api/calendar": {
        get: {
          ...operation("Свободные слоты"),
          parameters: [
            {
              name: "slug",
              in: "query",
              required: true,
              schema: { type: "string" },
            },
          ],
        },
      },
      "/api/login": { post: operation("Вход или регистрация", loginSchema) },
      "/api/logout": { post: operation("Выход", z.object({})) },
      "/api/businesses": {
        post: operation("Создание и настройка бизнеса", businessSchema),
      },
      "/api/bookings": { post: operation("Запись на сеанс", bookSchema, 201) },
      "/api/cancel": {
        post: operation("Отмена записи", z.object({ id: z.string().uuid() })),
      },
    },
  });
