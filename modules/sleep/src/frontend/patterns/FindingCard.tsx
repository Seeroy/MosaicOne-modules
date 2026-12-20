import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import type { FindingView, SideView } from "../../shared/contract.ts";
import { fromNoon } from "../../shared/clock.ts";
import { dayShort } from "../common/dates.ts";
import { CompareRow } from "./CompareRow.tsx";
import { FACTOR_ICONS } from "./factor-icons.ts";
import { verdictText } from "./verdict-text.ts";

export function FindingCard({ finding }: { finding: FindingView }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const { factor, verdict, examples } = finding;
  const Mark = FACTOR_ICONS[factor];
  const longest = Math.max(finding.with.asleep, finding.without.asleep, 1);
  const detail = (side: SideView): string =>
    [
      t("patterns.nights", { n: side.nights }),
      t("patterns.score", { n: side.score }),
      side.bed === null ? null : t("patterns.bed", { time: fromNoon(side.bed) }),
    ]
      .filter(Boolean)
      .join(" · ");
  return (
    <Card className="gap-3 p-4">
      <header className="flex items-start gap-2">
        <Mark weight="duotone" className="text-accent-text size-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold">{t(`factor.${factor}.title`)}</h2>
          <p className={verdict === "same" ? "text-muted-foreground text-[13px]" : "text-[13px]"}>
            {verdictText(finding, locale, t)}
          </p>
        </div>
      </header>
      <CompareRow
        name={t(`factor.${factor}.with`)}
        side={finding.with}
        longest={longest}
        strong
        detail={detail(finding.with)}
      />
      <CompareRow
        name={t("patterns.otherNights")}
        side={finding.without}
        longest={longest}
        strong={false}
        detail={detail(finding.without)}
      />
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-meta text-xs">{t("patterns.examples")}</span>
        {examples.map((night) => (
          <Button
            key={night.id}
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/m/sleep/${night.id}`)}
          >
            {dayShort(night.date, locale)}
          </Button>
        ))}
      </div>
    </Card>
  );
}
