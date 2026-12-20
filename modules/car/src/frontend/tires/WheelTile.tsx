import { useT } from "@mosaic/sdk/frontend";
import type { TireSetView } from "../../shared/contract.ts";
import type { WheelPosition } from "../../shared/kinds.ts";

export function WheelTile({
  position,
  wheel,
  set,
  onOpen,
}: {
  position: WheelPosition;
  wheel: TireSetView["wheels"][number] | undefined;
  set: TireSetView;
  onOpen: () => void;
}) {
  const t = useT();
  const week = wheel?.dotWeek ?? set.dotWeek;
  const year = wheel?.dotYear ?? set.dotYear;
  const made = year === null ? t("tires.noDot") : `DOT ${week ?? "?"}/${year}`;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="bg-surface-warm border-border hover:bg-track rounded-control focus-visible:ring-ring flex flex-col items-start gap-0.5 border p-3 text-left outline-none focus-visible:ring-2"
    >
      <span className="text-muted-foreground text-xs">{t(`wheelPositions.${position}`)}</span>
      <span className="font-mono text-sm tabular-nums">{made}</span>
      {wheel?.note && <span className="text-meta line-clamp-2 text-[11px]">{wheel.note}</span>}
    </button>
  );
}
