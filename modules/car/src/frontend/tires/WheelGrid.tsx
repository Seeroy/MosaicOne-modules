import { useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { TireSetView } from "../../shared/contract.ts";
import { WHEEL_POSITIONS, type WheelPosition } from "../../shared/kinds.ts";
import { WheelDialog } from "./WheelDialog.tsx";
import { WheelTile } from "./WheelTile.tsx";

export function WheelGrid({ set }: { set: TireSetView }) {
  const t = useT();
  const [opened, setOpened] = useState<WheelPosition | null>(null);
  const wheelAt = (position: WheelPosition) =>
    set.wheels.find((wheel) => wheel.position === position);
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[13px] font-medium">{t("tires.wheels")}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {WHEEL_POSITIONS.map((position) => (
          <WheelTile
            key={position}
            position={position}
            wheel={wheelAt(position)}
            set={set}
            onOpen={() => setOpened(position)}
          />
        ))}
      </div>
      {opened && (
        <WheelDialog
          setId={set.id}
          position={opened}
          wheel={wheelAt(opened)}
          onClose={() => setOpened(null)}
        />
      )}
    </section>
  );
}
