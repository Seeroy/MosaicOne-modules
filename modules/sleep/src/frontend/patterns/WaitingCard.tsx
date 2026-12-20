import { useT } from "@mosaic/sdk/frontend";
import { Hourglass } from "@phosphor-icons/react";
import type { PatternsView } from "../../shared/contract.ts";
import { MIN_GROUP } from "../../shared/limits.ts";
import { SectionCard } from "../common/SectionCard.tsx";

/** Factors there are too few nights for, with how far each side has got */
export function WaitingCard({ waiting }: { waiting: PatternsView["waiting"] }) {
  const t = useT();
  return (
    <SectionCard icon={Hourglass} title={t("patterns.waiting")}>
      <p className="text-muted-foreground text-[13px]">
        {t("patterns.waitingText", { n: MIN_GROUP })}
      </p>
      <ul className="divide-border flex flex-col divide-y">
        {waiting.map((item) => (
          <li key={item.factor} className="flex flex-wrap justify-between gap-x-3 py-2 text-[13px]">
            <span>{t(`factor.${item.factor}.title`)}</span>
            <span className="text-muted-foreground font-mono text-xs">
              {t("patterns.counts", { with: item.with, without: item.without })}
            </span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
