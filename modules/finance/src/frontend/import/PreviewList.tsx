import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { useState } from "react";
import type { Book, Preview } from "../../shared/contract.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { PreviewLine } from "./PreviewLine.tsx";
import { PreviewSummary } from "./PreviewSummary.tsx";

const PAGE = 100;

/** What a statement would add: the new lines are ticked, the ones already there are not */
export function PreviewList({
  preview,
  book,
  onUnsigned,
  onAdded,
}: {
  preview: Extract<Preview, { status: "rows" }>;
  book: Book;
  onUnsigned: (kind: "expense" | "income") => void;
  onAdded: () => void;
}) {
  const t = useT();
  const { act, busy } = useFinanceAction();
  const [picked, setPicked] = useState<ReadonlySet<number>>(
    () => new Set(preview.rows.filter((row) => row.state === "new").map((row) => row.index)),
  );
  const [categories, setCategories] = useState<Record<string, string | null>>({});
  const [shown, setShown] = useState(PAGE);
  const toggle = (index: number, on: boolean): void => {
    const next = new Set(picked);
    if (on) next.add(index);
    else next.delete(index);
    setPicked(next);
  };
  const add = async (): Promise<void> => {
    const input = {
      importId: preview.importId,
      include: [...picked].toSorted((a, b) => a - b),
      ...(Object.keys(categories).length > 0 && { categories }),
    };
    if (await act("finance.apply_import", input)) onAdded();
  };
  return (
    <div className="flex flex-col gap-3">
      <PreviewSummary preview={preview} onUnsigned={onUnsigned} />
      <ul className="divide-border flex flex-col divide-y divide-dashed">
        {preview.rows.slice(0, shown).map((row) => {
          const chosen = categories[String(row.index)];
          return (
            <PreviewLine
              key={row.index}
              row={row}
              book={book}
              picked={picked.has(row.index)}
              categoryId={chosen === undefined ? row.categoryId : chosen}
              onPick={(on) => toggle(row.index, on)}
              onCategory={(id) => setCategories({ ...categories, [String(row.index)]: id })}
            />
          );
        })}
      </ul>
      {preview.rows.length > shown && (
        <Button variant="outline" className="self-start" onClick={() => setShown(shown + PAGE)}>
          {t("more")}
        </Button>
      )}
      <div className="bg-popover border-border sticky bottom-0 flex justify-end border-t pt-3">
        <Button
          variant="primary"
          loading={busy}
          disabled={picked.size === 0}
          onClick={() => void add()}
        >
          {t("import.add", { n: picked.size })}
        </Button>
      </div>
    </div>
  );
}
