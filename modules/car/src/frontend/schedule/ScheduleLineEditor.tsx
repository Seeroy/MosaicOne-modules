import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Trash } from "@phosphor-icons/react";
import type { LineDraft } from "./lines.ts";

export function ScheduleLineEditor({
  line,
  onChange,
  onRemove,
}: {
  line: LineDraft;
  onChange: (line: LineDraft) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const field = (name: "title" | "km" | "months" | "words", label: string, numeric = false) => (
    <Input
      aria-label={label}
      placeholder={label}
      value={line[name]}
      inputMode={numeric ? "numeric" : "text"}
      onChange={(event) =>
        onChange({
          ...line,
          [name]: numeric ? event.target.value.replace(/\D/g, "") : event.target.value,
        })
      }
    />
  );
  return (
    <fieldset className="border-border rounded-card flex flex-col gap-2 border p-3">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">{field("title", t("fields.title"))}</div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("schedule.removeLine")}
          onClick={onRemove}
        >
          <Trash />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {field("km", t("fields.intervalKm"), true)}
        {field("months", t("fields.intervalMonths"), true)}
      </div>
      {field("words", t("fields.matchWords"))}
    </fieldset>
  );
}
