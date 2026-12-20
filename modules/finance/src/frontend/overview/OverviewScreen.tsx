import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus, Receipt } from "@phosphor-icons/react";
import { useState } from "react";
import { monthOf } from "../../shared/days.ts";
import { useBook, useOverview } from "../api/use-finance.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { type Editing, OperationWindow } from "../operations/OperationWindow.tsx";
import { ReceiptDialog } from "../receipt/ReceiptDialog.tsx";
import { AccountSummary } from "./AccountSummary.tsx";
import { BudgetSummary } from "./BudgetSummary.tsx";
import { CategoryBars } from "./CategoryBars.tsx";
import { MonthHero } from "./MonthHero.tsx";
import { MonthTrend } from "./MonthTrend.tsx";
import { QuickEntry } from "./QuickEntry.tsx";
import { RecentOperations } from "./RecentOperations.tsx";

/** The screen at `/m/finance`: the month at a glance and the line money is typed into */
export function OverviewScreen() {
  const t = useT();
  const navigate = useNavigate();
  const [month, setMonth] = useState<string>();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [scanning, setScanning] = useState(false);
  const overview = useOverview(month);
  const book = useBook();
  const data = overview.data;
  const failed = overview.error ?? book.error;
  const ready = data && book.data;

  return (
    <Page>
      <PageHeader
        title={t("screen.title")}
        subtitle={t("screen.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!ready} onClick={() => setScanning(true)}>
              <Receipt weight="duotone" aria-hidden="true" />
              {t("receipt.add")}
            </Button>
            <Button variant="primary" disabled={!ready} onClick={() => setEditing({ kind: "new" })}>
              <Plus weight="bold" aria-hidden="true" />
              {t("operation.add")}
            </Button>
          </div>
        }
      />
      {failed && !ready && (
        <LoadFailure
          error={failed}
          onRetry={() => void Promise.all([overview.refetch(), book.refetch()])}
        />
      )}
      {!ready && !failed && <Skeleton label={t("loading")} />}
      {ready && (
        <>
          <div data-tour="finance.phrase">
            <QuickEntry onReview={(draft) => setEditing({ kind: "draft", draft })} />
          </div>
          <MonthHero overview={data} current={monthOf(data.today)} onMonth={setMonth} />
          <div className="grid items-start gap-6 min-[900px]:grid-cols-2">
            <CategoryBars
              overview={data}
              onOpen={(category) =>
                navigate(`/m/finance/operations?month=${data.month}&category=${category}`)
              }
            />
            <BudgetSummary budgets={data.budgets} onOpen={() => navigate("/m/finance/budgets")} />
            <AccountSummary book={book.data} onOpen={() => navigate("/m/finance/accounts")} />
            <MonthTrend months={data.months} currency={data.base} />
          </div>
          <RecentOperations
            operations={data.recent}
            today={data.today}
            onOpen={(id) => setEditing({ kind: "saved", id })}
            onAll={() => navigate("/m/finance/operations")}
          />
          <OperationWindow editing={editing} book={book.data} onClose={() => setEditing(null)} />
          <ReceiptDialog
            open={scanning}
            onClose={() => setScanning(false)}
            onRead={(read) => {
              setScanning(false);
              setEditing({ kind: "draft", draft: read.draft, read });
            }}
          />
        </>
      )}
    </Page>
  );
}
