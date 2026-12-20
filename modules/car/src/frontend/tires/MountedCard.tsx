import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { PencilSimple } from "@phosphor-icons/react";
import type { TireSetView } from "../../shared/contract.ts";
import { Ring } from "../charts/Ring.tsx";
import { dayText, number } from "../common/format.ts";
import { SEASON_ICONS } from "./season-icons.ts";
import { TireWarnings } from "./TireWarnings.tsx";
import { WheelGrid } from "./WheelGrid.tsx";

const STROKES = { good: "stroke-success", fair: "stroke-warn", poor: "stroke-danger" } as const;

/** the set on the car: how worn it is, how far it went and when each wheel was made */
export function MountedCard({ set, onEdit }: { set: TireSetView; onEdit: () => void }) {
  const t = useT();
  const locale = useLocale();
  const Season = SEASON_ICONS[set.season];
  const km = (value: number) => t("units.km", { n: number(value, locale) });
  return (
    <>
      <Card className="flex-row items-center gap-4 p-4 sm:p-5">
        <Ring
          share={set.condition.percent / 100}
          stroke={STROKES[set.condition.level]}
          label={t("tires.condition")}
          value={`${set.condition.percent}%`}
        />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <Badge variant="outline">
            <Season weight="duotone" aria-hidden="true" />
            {t(`seasons.${set.season}`)}
          </Badge>
          <div className="flex w-full items-center gap-1">
            <h2 className="min-w-0 flex-1 text-[17px] leading-snug font-semibold">{set.title}</h2>
            <Button variant="ghost" size="icon" aria-label={t("tires.edit")} onClick={onEdit}>
              <PencilSimple weight="duotone" />
            </Button>
          </div>
          <p className="text-muted-foreground text-[13px]">
            {[
              set.size,
              t("tires.total", { km: km(set.mileage) }),
              set.seasonMileage === null ? "" : t("tires.season", { km: km(set.seasonMileage) }),
              set.mountedOn === null
                ? ""
                : t("tires.mountedSince", { date: dayText(set.mountedOn, locale) }),
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      </Card>
      <TireWarnings warnings={set.warnings} />
      <WheelGrid set={set} />
    </>
  );
}
