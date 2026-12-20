import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowRight, Trash } from "@phosphor-icons/react";
import type { Book } from "../../shared/contract.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { RuleForm } from "./RuleForm.tsx";

export function RuleList({ book }: { book: Book }) {
  const t = useT();
  const { act, busy } = useFinanceAction();
  const nameOf = (id: string): string => book.categories.find((item) => item.id === id)?.name ?? "";
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-[13px]">{t("rules.about")}</p>
      {book.rules.length === 0 ? (
        <p className="text-meta text-sm">{t("rules.empty")}</p>
      ) : (
        <ul className="divide-border flex flex-col divide-y divide-dashed">
          {book.rules.map((rule) => (
            <li key={rule.id} className="flex min-h-11 items-center gap-2">
              <span className="min-w-0 truncate font-mono text-[13px]">{rule.pattern}</span>
              <ArrowRight className="text-meta size-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{nameOf(rule.categoryId)}</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("rules.delete", { pattern: rule.pattern })}
                disabled={busy}
                onClick={() => void act("finance.remove_rule", { id: rule.id })}
              >
                <Trash />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <RuleForm book={book} />
    </div>
  );
}
