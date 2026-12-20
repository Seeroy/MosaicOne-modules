import { useT } from "@mosaic/sdk/frontend";
import { ListDashes } from "@phosphor-icons/react";
import type { NightView } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { NightRow } from "./NightRow.tsx";

export function NightList({
  nights,
  onOpen,
}: {
  nights: readonly NightView[];
  onOpen: (id: string) => void;
}) {
  const t = useT();
  return (
    <SectionCard icon={ListDashes} title={t("list.title")}>
      {nights.length === 0 ? (
        <p className="text-muted-foreground text-[13px]">{t("list.empty")}</p>
      ) : (
        <ul className="divide-border flex flex-col divide-y">
          {nights.map((night) => (
            <NightRow key={night.id} night={night} onOpen={() => onOpen(night.id)} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
