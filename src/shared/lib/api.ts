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

  const result = await response.json();

  if (!response.ok) throw new Error(result.error);

  return result;
};
