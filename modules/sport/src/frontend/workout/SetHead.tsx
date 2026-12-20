import { useT } from "@mosaic/sdk/frontend";
import type { Column } from "./workout-draft.ts";

/** names the columns of the sets, the cells carry the same words for a screen reader */
export function SetHead({ columns }: { columns: readonly Column[] }) {
  const t = useT();
  return (
    <div className="text-meta flex items-center gap-1.5 text-center text-[11px]" aria-hidden="true">
      <span className="w-14 shrink-0">{t("set.count")}</span>
      <span className="invisible font-mono text-xs">x</span>
      <div className="grid min-w-0 flex-1 auto-cols-fr grid-flow-col gap-1.5">
        {columns.map((column) => (
          <span key={column} className="truncate">
            {t(`set.${column}`)}
          </span>
        ))}
      </div>
      <span className="size-8 shrink-0" />
    </div>
  );
}
