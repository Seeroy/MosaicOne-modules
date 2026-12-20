import { useT } from "@mosaic/sdk/frontend";
import { ShieldCheck, ShieldWarning } from "@phosphor-icons/react";
import type { OverviewData } from "../../shared/screens-contract.ts";

export function OsagoChip({
  osago,
  onClick,
}: {
  osago: NonNullable<OverviewData["osago"]>;
  onClick: () => void;
}) {
  const t = useT();
  const calm = osago.state === "active" || osago.state === "future";
  const IconComponent = calm ? ShieldCheck : ShieldWarning;
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-surface-solid text-foreground focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium shadow-sm outline-none focus-visible:ring-2"
    >
      <IconComponent
        weight="duotone"
        className={`size-4 ${calm ? "text-success" : "text-warn"}`}
        aria-hidden="true"
      />
      {osago.state === "expired"
        ? t("insurance.osagoEnded")
        : t("insurance.osagoLeft", { n: Math.max(osago.daysLeft, 0) })}
    </button>
  );
}
