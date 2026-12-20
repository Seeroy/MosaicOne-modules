/** how two names of an exercise are compared */
export const nameKey = (name: string): string =>
  name
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export const capitalized = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);
