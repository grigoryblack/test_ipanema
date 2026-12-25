/** Форматирует российский номер по мере набора. */
export const phoneMask = (input: string) => {
  const digits = input.replace(/\D/g, "").replace(/^[78]/, "").slice(0, 10);

  return digits
    ? "+7 (" +
        digits.slice(0, 3) +
        (digits.length > 3 ? ") " + digits.slice(3, 6) : "") +
        (digits.length > 6 ? "-" + digits.slice(6, 8) : "") +
        (digits.length > 8 ? "-" + digits.slice(8) : "")
    : "";
};
