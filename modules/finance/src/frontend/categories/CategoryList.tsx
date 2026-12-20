import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowDownLeft, ArrowUpRight, PencilSimple, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { Book } from "../../shared/contract.ts";
import type { CategoryKind } from "../../shared/kinds.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";
import { CategoryEditor } from "./CategoryEditor.tsx";

const NEW = "new";

export function CategoryList({ book }: { book: Book }) {
  const t = useT();
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [editing, setEditing] = useState<string | null>(null);
  const kinds = [
    { value: "expense", label: t("kind.expenses"), icon: ArrowUpRight },
    { value: "income", label: t("kind.incomes"), icon: ArrowDownLeft },
  ] as const;
  const close = (): void => setEditing(null);
  return (
    <div className="flex flex-col gap-3">
      <Segmented label={t("fields.kind")} options={kinds} value={kind} onChange={setKind} />
      <ul className="divide-border flex flex-col divide-y divide-dashed">
        {book.categories
          .filter((category) => category.kind === kind)
          .map((category) => {
            const IconComponent = CATEGORY_ICON[category.icon];
            return (
              <li key={category.id} className="py-1">
                {editing === category.id ? (
                  <CategoryEditor category={category} kind={kind} onDone={close} />
                ) : (
                  <div className="flex min-h-11 items-center gap-2">
                    <IconComponent
                      weight="duotone"
                      className="text-accent-text size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate">{category.name}</span>
                    {category.archived && (
                      <span className="text-meta text-xs">{t("categories.hidden")}</span>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("categories.edit", { name: category.name })}
                      onClick={() => setEditing(category.id)}
                    >
                      <PencilSimple />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
      </ul>
      {editing === NEW ? (
        <CategoryEditor key={kind} category={undefined} kind={kind} onDone={close} />
      ) : (
        <Button variant="outline" className="self-start" onClick={() => setEditing(NEW)}>
          <Plus weight="bold" aria-hidden="true" />
          {t("categories.add")}
        </Button>
      )}
    </div>
  );
}
