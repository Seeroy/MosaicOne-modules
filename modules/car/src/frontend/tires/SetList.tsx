import { useLocale, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowsClockwise } from "@phosphor-icons/react";
import type { TireSetView } from "../../shared/contract.ts";
import { number } from "../common/format.ts";
import { Section } from "../common/Section.tsx";
import { SEASON_ICONS } from "./season-icons.ts";
import { TireWarnings } from "./TireWarnings.tsx";

/** sets off the car as rows: what they are, how worn, and the way to put one on */
export function SetList({
  title,
  sets,
  onEdit,
  onPutOn,
}: {
  title?: string;
  sets: readonly TireSetView[];
  onEdit: (set: TireSetView) => void;
  onPutOn?: ((set: TireSetView) => void) | undefined;
}) {
  const t = useT();
  const locale = useLocale();
  const rows = sets.map((set) => (
    <div key={set.id} className="flex flex-col gap-2">
      <ListCard>
        <ListRow
          wrap
          lead={<IconTile icon={SEASON_ICONS[set.season]} tone={3} />}
          title={set.title}
          note={[set.size, t("units.km", { n: number(set.mileage, locale) }), set.storage ?? ""]
            .filter(Boolean)
            .join(", ")}
          end={
            <>
              {set.condition.percent}%<span className="sr-only">{t("tires.condition")}</span>
            </>
          }
          chevron
          onClick={() => onEdit(set)}
        />
        {onPutOn && (
          <Button variant="ghost" className="h-11 w-full rounded-none" onClick={() => onPutOn(set)}>
            <ArrowsClockwise weight="duotone" aria-hidden="true" />
            {t("tires.putOn")}
          </Button>
        )}
      </ListCard>
      <TireWarnings warnings={set.warnings} />
    </div>
  ));
  if (!title) return <div className="flex flex-col gap-3">{rows}</div>;
  return (
    <Section bare title={title} className="pt-3">
      {rows}
    </Section>
  );
}
