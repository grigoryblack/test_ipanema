/** Соответствия для формирования публичных адресов из русских названий. */
export const TRANSLITERATION = new Map(
  [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"].map((letter, index) => [
    letter,
    "a b v g d e yo zh z i y k l m n o p r s t u f h ts ch sh sch  y  e yu ya".split(
      " ",
    )[index],
  ]),
);
