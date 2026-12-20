import { useT } from "@mosaic/sdk/frontend";
import { Lightbulb } from "@phosphor-icons/react";
import type { DayView } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { AdviceRow } from "./AdviceRow.tsx";

/** What is worth saying about today, counted by code; and what could not be taken into account */
export function AdviceCard({ day }: { day: DayView }) {
  const t = useT();
  return (
    <SectionCard icon={Lightbulb} title={t("advice.title")}>
      {day.advice.length === 0 ? (
        <p className="text-muted-foreground text-[13px]">{t("advice.nothing")}</p>
      ) : (
        <ul className="divide-border divide-y">
          {day.advice.map((advice) => (
            <AdviceRow key={advice.code} advice={advice} />
          ))}
        </ul>
      )}
      {day.missing.map((source) => (
        <p key={source} className="text-meta text-xs">
          {t(`outside.${source}`)}
        </p>
      ))}
      <p className="text-meta text-xs">{t("advice.caveat")}</p>
    </SectionCard>
  );
}
