import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { X } from "@phosphor-icons/react";
import type { Column, SetRow } from "./workout-draft.ts";

/** One row of identical sets: how many, and what each was */
export function SetLine({
  row,
  columns,
  index,
  onChange,
  onRemove,
}: {
  row: SetRow;
  columns: readonly Column[];
  index: number;
  onChange: (row: SetRow) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const cell = (name: "count" | Column) => (
    <Input
      key={name}
      value={row[name]}
      inputMode={name === "time" ? "text" : "decimal"}
      aria-label={`${t(`set.${name}`)}, ${t("set.row", { n: index + 1 })}`}
      placeholder={t(`set.${name}`)}
      onChange={(event) => onChange({ ...row, [name]: event.target.value })}
      className="px-2 text-center font-mono"
    />
  );
  return (
    <li className="flex items-center gap-1.5">
      <div className="w-14 shrink-0">{cell("count")}</div>
      <span className="text-meta font-mono text-xs" aria-hidden="true">
        x
      </span>
      <div className="grid min-w-0 flex-1 auto-cols-fr grid-flow-col gap-1.5">
        {columns.map(cell)}
      </div>
      <Button variant="ghost" size="icon-sm" aria-label={t("set.remove")} onClick={onRemove}>
        <X />
      </Button>
    </li>
  );
}
