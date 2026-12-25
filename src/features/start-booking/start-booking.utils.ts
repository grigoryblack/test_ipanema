/** Извлекает только код календаря, исключая переходы на сторонние сайты. */
export const calendarSlug = (input: string) => {
  const value = input.trim();

  const path = URL.canParse(value) ? new URL(value).pathname : value;

  return /^(?:\/?book\/)?([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(path)?.[1];
};
