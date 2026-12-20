import type { MarkableDay } from "../../../shared/gym/contract.ts";
import { visitsText } from "../../../shared/gym/format.ts";

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** where a visit of the day would go, before it is marked */
export function chargeNote({ charge }: MarkableDay, locale: string, t: Translate): string {
  if (charge.reason) return t(`gym.charge.${charge.reason}`);
  return charge.left === null
    ? t("gym.charge.unlimited", { club: charge.club ?? "" })
    : t("gym.charge.left", { left: visitsText(charge.left, locale) });
}
