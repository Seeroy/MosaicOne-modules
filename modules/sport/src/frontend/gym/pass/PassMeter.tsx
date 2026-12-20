import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { daysText } from "../../../shared/gym/format.ts";
import { MAX_PUNCHES } from "../../../shared/gym/limits.ts";
import { PunchHoles } from "./PunchHoles.tsx";

/** what is used up: holes for a pack of visits, a bar for a large pack and for the days of a term */
export function PassMeter({ membership }: { membership: MembershipView }) {
  const t = useT();
  const locale = useLocale();
  const { visitsTotal, used, days, daysLeft } = membership;
  if (visitsTotal !== null) {
    return visitsTotal <= MAX_PUNCHES ? (
      <PunchHoles total={visitsTotal} used={used} />
    ) : (
      <Progress
        meter
        value={used}
        max={visitsTotal}
        label={t("gym.pass.punched", { used, total: visitsTotal })}
      />
    );
  }
  if (days === null || daysLeft === null) return null;
  const passed = Math.max(0, days - daysLeft);
  return (
    <Progress
      meter
      value={passed}
      max={days}
      className="h-2"
      label={t("gym.pass.termPassed", {
        passed: daysText(passed, locale),
        days: daysText(days, locale),
      })}
    />
  );
}
