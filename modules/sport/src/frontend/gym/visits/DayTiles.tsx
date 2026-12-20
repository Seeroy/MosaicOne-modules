import { useT } from "@mosaic/sdk/frontend";
import { Footprints } from "@phosphor-icons/react";
import type { MarkableDay } from "../../../shared/gym/contract.ts";
import { useSportAction } from "../../api/use-sport-action.ts";
import { SectionCard } from "../../common/SectionCard.tsx";
import { DayTile } from "./DayTile.tsx";

export function DayTiles({
  days,
  today,
  onOpen,
}: {
  days: readonly MarkableDay[];
  today: string;
  onOpen: (visitId: string) => void;
}) {
  const t = useT();
  const { act, busy } = useSportAction();
  return (
    <SectionCard icon={Footprints} title={t("gym.days.title")}>
      <ul className="grid gap-2 sm:grid-cols-3">
        {days.map((day) => (
          <DayTile
            key={day.date}
            day={day}
            today={today}
            busy={busy}
            onMark={() => void act("sport.check_in", { date: day.date })}
            onOpen={onOpen}
          />
        ))}
      </ul>
    </SectionCard>
  );
}
