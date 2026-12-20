import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { X } from "@phosphor-icons/react";
import { MAX_NAME } from "../../shared/limits.ts";
import { minutesOf, type RowForm } from "./report-form.ts";

export function ItemLine({
  row,
  number,
  onChange,
  onRemove,
}: {
  row: RowForm;
  number: number;
  onChange: (patch: Partial<RowForm>) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const badTime = row.time.trim() !== "" && minutesOf(row.time) === null;
  return (
    <div className="flex items-center gap-2">
      <Input
        value={row.name}
        maxLength={MAX_NAME}
        placeholder={t("fields.appName")}
        aria-label={t("fields.appNameOf", { n: number })}
        onChange={(event) => onChange({ name: event.target.value, kind: undefined })}
        className="min-w-0 flex-1"
      />
      <Input
        value={row.time}
        placeholder={t("fields.timeHint")}
        aria-label={t("fields.timeOf", { n: number })}
        aria-invalid={badTime || undefined}
        onChange={(event) => onChange({ time: event.target.value })}
        className="w-28 font-mono sm:w-32"
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("fields.removeApp", { n: number })}
        onClick={onRemove}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
