import { useT } from "@mosaic/sdk/frontend";
import { CheckCircle, Info, WarningCircle } from "@phosphor-icons/react";
import { type Advice, ADVICE_TONE, adviceText } from "../../shared/advice.ts";

const LOOK = {
  note: [Info, "text-accent-text"],
  good: [CheckCircle, "text-success"],
  watch: [WarningCircle, "text-warn"],
} as const;

export function AdviceRow({ advice }: { advice: Advice }) {
  const t = useT();
  const [Mark, tone] = LOOK[ADVICE_TONE[advice.code]];
  return (
    <li className="flex gap-2.5 py-2 text-[13px] leading-relaxed">
      <Mark weight="duotone" className={`mt-0.5 size-4 shrink-0 ${tone}`} aria-hidden="true" />
      <span>{adviceText(advice, t)}</span>
    </li>
  );
}
