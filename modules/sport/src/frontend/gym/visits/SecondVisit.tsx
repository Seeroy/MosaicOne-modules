import { useT } from "@mosaic/sdk/frontend";
import { Switch } from "@mosaic/ui/components/ui/switch";
import { Info } from "@phosphor-icons/react";
import { useId } from "react";
import type { DayClash } from "./visit-draft.ts";

/** says what a day that already has a visit means for this one */
export function SecondVisit({
  clash,
  second,
  onChange,
}: {
  clash: DayClash;
  second: boolean;
  onChange: (second: boolean) => void;
}) {
  const t = useT();
  const id = useId();
  if (clash === "none") return null;
  return (
    <div className="bg-surface-warm rounded-control flex flex-col gap-2 p-3 text-[13px]">
      <p className="flex items-start gap-2">
        <Info
          weight="duotone"
          className="text-accent-text mt-0.5 size-4 shrink-0"
          aria-hidden="true"
        />
        {t(clash === "joins" ? "gym.visit.joins" : "gym.visit.taken")}
      </p>
      <div className="flex items-center gap-3">
        <Switch id={id} checked={second} onCheckedChange={onChange} />
        <label htmlFor={id}>{t("gym.visit.second")}</label>
      </div>
    </div>
  );
}
