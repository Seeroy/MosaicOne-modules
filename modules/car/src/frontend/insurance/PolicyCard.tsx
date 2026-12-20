import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { cn } from "@mosaic/ui/lib/utils";
import type { PolicyView } from "../../shared/insurance-contract.ts";
import { dayText, number } from "../common/format.ts";

/** the face of a policy: whose it is, the days it has left in large figures and between which days */
export function PolicyCard({ policy }: { policy: PolicyView }) {
  const t = useT();
  const locale = useLocale();
  const calm = policy.state === "active" || policy.state === "future";
  return (
    <div
      className={cn(
        "border-border rounded-card relative flex shrink-0 flex-col gap-4 overflow-hidden border p-4",
        calm ? "bg-success/14" : "bg-warn/14",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-muted-foreground text-xs font-medium">
            {t(`policyKinds.${policy.kind}`)}
          </span>
          <span className="text-lg leading-snug font-semibold break-words">
            {policy.insurer ?? t(`policyKinds.${policy.kind}`)}
          </span>
        </div>
        <p className="flex shrink-0 flex-col items-end">
          <span className="text-4xl leading-none font-semibold tabular-nums">
            {number(Math.max(policy.daysLeft, 0), locale)}
          </span>
          <span className="text-muted-foreground text-xs">{t("insurance.daysLeft")}</span>
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Progress
          value={policy.passed * 100}
          aria-label={t("insurance.passed")}
          indicatorClassName={calm ? "bg-success" : "bg-warn"}
        />
        <p className="text-muted-foreground flex justify-between gap-3 text-xs tabular-nums">
          <span>{dayText(policy.startsOn, locale)}</span>
          <span>{dayText(policy.endsOn, locale)}</span>
        </p>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-[13px]">
        <span className="font-mono tabular-nums">{policy.number}</span>
        {policy.state !== "active" && (
          <span className="font-medium">{t(`insurance.stateNote.${policy.state}`)}</span>
        )}
      </div>
    </div>
  );
}
