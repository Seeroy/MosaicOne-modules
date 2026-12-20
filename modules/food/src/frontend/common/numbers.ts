/** what a field holds: nothing, a number written with either separator, or something else */
export function readNumber(text: string): number | null | undefined {
  const kept = text.trim().replace(",", ".");
  if (kept === "") return null;
  const value = Number(kept);
  return Number.isFinite(value) ? value : undefined;
}

export const writtenNumber = (value: number | null, locale: string): string => {
  if (value === null) return "";
  const text = String(Math.round(value * 10) / 10);
  return locale === "en" ? text : text.replace(".", ",");
};
