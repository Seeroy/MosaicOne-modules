/** keeps the length of the text, so a span found in it points at the same words of the original */
export const normalized = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/(?<=\d),(?=\d)/g, ".")
    .replace(/(?<=\d\s?)[х×*](?=\s?\d)/g, "x");
