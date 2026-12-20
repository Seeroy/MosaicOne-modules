import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { PencilSimple } from "@phosphor-icons/react";
import type { Overview } from "../../shared/contract.ts";
import type { Device } from "../../shared/kinds.ts";

/** The records of the shown day, one per device, each opens as a form */
export function DayDevices({
  found,
  onOpen,
}: {
  found: Overview;
  onOpen: (device: Device) => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-2">
      {found.devices.map(({ device }) => (
        <Button key={device} variant="outline" onClick={() => onOpen(device)}>
          <PencilSimple weight="duotone" aria-hidden="true" />
          {t("day.correct", { device: t(`devices.${device}`) })}
        </Button>
      ))}
    </div>
  );
}
