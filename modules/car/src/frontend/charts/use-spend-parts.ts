import { useT } from "@mosaic/sdk/frontend";
import { SPEND_GROUPS } from "../../domain/spend.ts";
import type { SpendView } from "../../shared/screens-contract.ts";
import { SPEND_TONES } from "./spend-tones.ts";

export interface Part {
  key: string;
  label: string;
  value: number;
  fill: string;
  stroke: string;
}

/** the spending of a time as the named and coloured parts the charts draw, empty ones left out */
export function useSpendParts() {
  const t = useT();
  return (spend: SpendView): Part[] =>
    SPEND_GROUPS.filter((group) => spend[group] > 0).map((group) => ({
      key: group,
      label: t(`spend.${group}`),
      value: spend[group],
      ...SPEND_TONES[group],
    }));
}
