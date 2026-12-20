/** how names of merchants, accounts and categories are compared */
export const plain = (text: string): string =>
  text.toLowerCase().replaceAll("ё", "е").replace(/\s+/g, " ").trim();

/** the words of a text, plain */
export const wordsIn = (text: string): string[] => plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/** a word of the text begins with the stem */
export const hasStem = (words: readonly string[], stem: string): boolean =>
  words.some((word) => (stem.length < 4 ? word === stem : word.startsWith(stem)));
