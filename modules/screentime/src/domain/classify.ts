import type { Rule } from "./model.ts";

/** an exact rule wins, then the longest piece a name holds, null when no rule speaks of it */
export function categoryOf(key: string, rules: readonly Rule[]): string | null {
  const exact = rules.find((rule) => rule.match === "exact" && rule.key === key);
  if (exact) return exact.categoryId;
  let best: Rule | undefined;
  for (const rule of rules) {
    if (rule.match !== "contains" || !key.includes(rule.key)) continue;
    if (!best || rule.key.length > best.key.length) best = rule;
  }
  return best?.categoryId ?? null;
}
