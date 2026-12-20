import type { Translate } from "@mosaic/sdk";
import type { FindingView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";

export function verdictText(finding: FindingView, locale: string, t: Translate): string {
  const { with: yes, without: no, verdict } = finding;
  const time = (minutes: number) => formatMinutes(Math.abs(minutes), locale);
  switch (verdict) {
    case "shorter":
    case "longer":
      return t(`verdict.${verdict}`, { diff: time(yes.asleep - no.asleep) });
    case "worse":
    case "better":
      return t(`verdict.${verdict}`, { diff: Math.abs(yes.score - no.score) });
    case "laterBed":
    case "earlierBed":
      return t(`verdict.${verdict}`, { diff: time((yes.bed ?? 0) - (no.bed ?? 0)) });
    case "same":
      return t("verdict.same");
    default:
      return verdict satisfies never;
  }
}
