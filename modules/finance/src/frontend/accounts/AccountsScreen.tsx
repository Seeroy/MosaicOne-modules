import { type ScreenProps, useLinkedItem, useLocale, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { ArrowsLeftRight, Plus, Wallet } from "@phosphor-icons/react";
import { useState } from "react";
import { useBook } from "../api/use-finance.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { ForeignNote } from "../common/ForeignNote.tsx";
import { money } from "../common/format.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { type Editing, OperationWindow } from "../operations/OperationWindow.tsx";
import { AccountGrid } from "./AccountGrid.tsx";
import { AccountWindow } from "./AccountWindow.tsx";

/** The screen at `/m/finance/accounts`: where the money is */
export function AccountsScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const locale = useLocale();
  const book = useBook();
  const linked = useLinkedItem("/m/finance/accounts", params?.["id"]);
  const [adding, setAdding] = useState(false);
  const [moving, setMoving] = useState<Editing | null>(null);
  const data = book.data;
  const open = data?.accounts.filter((account) => !account.archived) ?? [];
  const unrated =
    data?.accounts
      .filter((account) => !account.archived && account.inBase === null)
      .map((account) => ({ currency: account.currency, amount: account.balance })) ?? [];

  return (
    <Page>
      <PageHeader
        title={t("accounts.title")}
        subtitle={t("accounts.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={open.length < 2}
              onClick={() => setMoving({ kind: "new", as: "transfer" })}
            >
              <ArrowsLeftRight weight="duotone" aria-hidden="true" />
              {t("kind.transfer")}
            </Button>
            <Button variant="primary" disabled={!data} onClick={() => setAdding(true)}>
              <Plus weight="bold" aria-hidden="true" />
              {t("accounts.add")}
            </Button>
          </div>
        }
      />
      {book.isError && !data && (
        <LoadFailure error={book.error} onRetry={() => void book.refetch()} />
      )}
      {!data && !book.isError && <Skeleton label={t("loading")} />}
      {data && (
        <>
          {data.accounts.length === 0 ? (
            <EmptyNote
              icon={Wallet}
              title={t("accounts.empty")}
              text={t("accounts.emptyText")}
              action={
                <Button variant="primary" onClick={() => setAdding(true)}>
                  <Plus weight="bold" aria-hidden="true" />
                  {t("accounts.add")}
                </Button>
              }
            />
          ) : (
            <>
              <Card className="gap-1 p-4">
                <p className="text-muted-foreground font-mono text-xs">{t("accounts.total")}</p>
                <p className="font-mono text-4xl font-semibold tracking-tight tabular-nums">
                  {money(data.total, data.base, locale)}
                </p>
                <ForeignNote unconverted={unrated} ratesDay={data.ratesDay} />
              </Card>
              <AccountGrid accounts={data.accounts} base={data.base} onOpen={linked.open} />
            </>
          )}
          <AccountWindow
            adding={adding}
            id={linked.id}
            book={data}
            onClose={() => (adding ? setAdding(false) : linked.close())}
          />
          <OperationWindow editing={moving} book={data} onClose={() => setMoving(null)} />
        </>
      )}
    </Page>
  );
}
