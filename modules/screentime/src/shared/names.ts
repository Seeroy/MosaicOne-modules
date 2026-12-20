/** one app under any spelling: case, `ё`, spacing and a leading `www.` do not tell names apart */
export const nameKey = (name: string): string =>
  name
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?/, "")
    .replace(/\/+$/, "");

export const looksLikeSite = (name: string): boolean =>
  /^(?:https?:\/\/)?[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.\p{L}{2,}(?:\/\S*)?$/u.test(name.trim());
