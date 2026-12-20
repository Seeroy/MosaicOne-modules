import { useT } from "@mosaic/sdk/frontend";
import { Switch } from "@mosaic/ui/components/ui/switch";
import { useId } from "react";

export function RememberRule({
  merchant,
  checked,
  onChange,
}: {
  merchant: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const t = useT();
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <label htmlFor={id} className="text-[13px]">
        {t("operation.remember", { merchant: merchant.trim() })}
      </label>
    </div>
  );
}
