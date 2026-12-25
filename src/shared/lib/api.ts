/** Ошибка API с машинным кодом для обработки на клиенте. */
export type ApiError = Error & { code?: string };

/** Запрашивает JSON и показывает сообщения API без деталей транспорта. */
export const api = async <T>(path: string, data?: unknown): Promise<T> => {
  const response = await fetch(
    "/api/" + path,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );

  const result: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const body = result as { error?: string; code?: string } | null;

    const error = new Error(body?.error ?? "Ошибка сервера") as ApiError;

    error.code = body?.code;

    throw error;
  }

  return result as T;
};
