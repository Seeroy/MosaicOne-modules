import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Checkbox } from "@mosaic/ui/components/ui/checkbox";
import { cn } from "@mosaic/ui/lib/utils";
import type { Book, PreviewRow } from "../../shared/contract.ts";
import { money, shortDay } from "../common/format.ts";
import { CategorySelect } from "../operations/CategorySelect.tsx";
import { NONE } from "../operations/operation-draft.ts";

export function PreviewLine({
  row,
  book,
  picked,
  categoryId,
  onPick,
  onCategory,
}: {
  row: PreviewRow;
  book: Book;
  picked: boolean;
  categoryId: string | null;
  onPick: (picked: boolean) => void;
  onCategory: (id: string | null) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const foreign = row.state === "foreign";
  const sum = money(row.amount, row.currency, locale);
  const label = `${shortDay(row.date, locale)}, ${row.description}, ${sum}`;
  return (
    <li className={cn("flex flex-wrap items-center gap-3 py-2", !picked && "opacity-60")}>
      <Checkbox checked={picked} disabled={foreign} aria-label={label} onCheckedChange={onPick} />
      <span className="flex min-w-40 flex-1 flex-col">
        <span className="truncate text-sm">{row.description || t(`kind.${row.kind}`)}</span>
        <span className="text-muted-foreground flex items-center gap-2 text-xs">
          {shortDay(row.date, locale)}
          {row.state !== "new" && <Badge variant="outline">{t(`import.state.${row.state}`)}</Badge>}
        </span>
      </span>
      <span
        className={cn("font-mono text-sm tabular-nums", row.kind === "income" && "text-success")}
      >
        {row.kind === "income" ? `+${sum}` : `−${sum}`}
      </span>
      {picked && (
        <span className="w-44 max-sm:w-full">
          <CategorySelect
            id={`finance-row-${row.index}`}
            categories={book.categories}
            kind={row.kind}
            value={categoryId ?? NONE}
            auto={false}
            onChange={(value) => onCategory(value === NONE ? null : value)}
          />
        </span>
      )}
    </li>
  );
}
