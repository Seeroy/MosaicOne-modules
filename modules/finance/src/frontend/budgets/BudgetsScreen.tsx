import { type ScreenProps, useLinkedItem, useLocale, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Plus, Target } from "@phosphor-icons/react";
import { useState } from "react";
import { monthOf } from "../../shared/days.ts";
import { useBook, useBudgets } from "../api/use-finance.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { money } from "../common/format.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { MonthSwitcher } from "../common/MonthSwitcher.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { BudgetMeter } from "./BudgetMeter.tsx";
import { BudgetWindow } from "./BudgetWindow.tsx";

/** The screen at `/m/finance/budgets`: the limits of a month and how close each one is */
export function BudgetsScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const locale = useLocale();
  const [month, setMonth] = useState<string>();
  const book = useBook();
  const budgets = useBudgets(month);
  const linked = useLinkedItem("/m/finance/budgets", params?.["id"]);
  const [adding, setAdding] = useState(false);
  const failed = budgets.error ?? book.error;
  const ready = budgets.data && book.data;

  return (
    <Page>
      <PageHeader
        title={t("budgets.title")}
        subtitle={t("budgets.subtitle")}
        actions={
          <Button variant="primary" disabled={!ready} onClick={() => setAdding(true)}>
            <Plus weight="bold" aria-hidden="true" />
            {t("budget.add")}
          </Button>
        }
      />
      {failed && !ready && (
        <LoadFailure
          error={failed}
          onRetry={() => void Promise.all([budgets.refetch(), book.refetch()])}
        />
      )}
      {!ready && !failed && <Skeleton label={t("loading")} />}
      {ready && (
        <>
          <MonthSwitcher
            month={budgets.data.month}
            current={monthOf(book.data.today)}
            onChange={setMonth}
          />
          {budgets.data.budgets.length === 0 ? (
            <EmptyNote
              icon={Target}
              title={t("budgets.empty")}
              text={t("budgets.emptyText")}
              action={
                <Button variant="primary" onClick={() => setAdding(true)}>
                  <Plus weight="bold" aria-hidden="true" />
                  {t("budget.add")}
                </Button>
              }
            />
          ) : (
            <ul className="grid gap-4 min-[760px]:grid-cols-2">
              {budgets.data.budgets.map((budget) => (
                <li key={budget.id}>
                  <Card className="p-0">
                    <button
                      type="button"
                      onClick={() => linked.open(budget.id)}
                      className="focus-visible:ring-ring rounded-card w-full cursor-pointer p-4 text-left outline-none focus-visible:ring-2"
                    >
                      <BudgetMeter budget={budget} />
                      {budget.unconverted.length > 0 && (
                        <span className="text-warn mt-2 block text-xs">
                          {t("rates.missing", {
                            sums: budget.unconverted
                              .map((item) => money(item.amount, item.currency, locale))
                              .join(", "),
                          })}
                        </span>
                      )}
                    </button>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          <BudgetWindow
            adding={adding}
            id={linked.id}
            budgets={budgets.data}
            book={book.data}
            onClose={() => (adding ? setAdding(false) : linked.close())}
          />
        </>
      )}
    </Page>
  );
}
