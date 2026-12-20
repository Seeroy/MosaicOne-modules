import { type ScreenProps, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { FileArrowUp, Plus, Tag } from "@phosphor-icons/react";
import { useState } from "react";
import { monthOf } from "../../shared/days.ts";
import { PAGE_SIZE } from "../../shared/limits.ts";
import { useBook, useOperations } from "../api/use-finance.ts";
import { CategoriesDialog } from "../categories/CategoriesDialog.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { ImportDialog } from "../import/ImportDialog.tsx";
import { Filters } from "./Filters.tsx";
import { type Filter, filterOf, queryOf } from "./filter.ts";
import { OperationList } from "./OperationList.tsx";
import { type Editing, OperationWindow } from "./OperationWindow.tsx";

const BASE = "/m/finance/operations";

/** The screen at `/m/finance/operations`: the whole ledger; `/<id>` opens one over it */
export function OperationsScreen({ params, query }: Partial<ScreenProps>) {
  const t = useT();
  const book = useBook();
  const [filter, setFilter] = useState<Filter>(() => filterOf(query ?? {}));
  const [shown, setShown] = useState(PAGE_SIZE);
  const month = filter.month ?? (book.data && monthOf(book.data.today));
  const asked = { ...queryOf(filter, month), shown: String(shown) };
  const list = useOperations(asked, month !== undefined);
  const linked = useLinkedItem(BASE, params?.["id"]);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sorting, setSorting] = useState(false);
  const failed = list.error ?? book.error;
  const ready = list.data && book.data && month;
  const editing: Editing | null = adding
    ? { kind: "new" }
    : linked.id === undefined
      ? null
      : { kind: "saved", id: linked.id };
  const narrow = (patch: Partial<Filter>): void => {
    setFilter({ ...filter, ...patch });
    setShown(PAGE_SIZE);
  };

  return (
    <Page>
      <PageHeader
        title={t("operations.title")}
        subtitle={t("operations.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!ready} onClick={() => setSorting(true)}>
              <Tag weight="duotone" aria-hidden="true" />
              {t("categories.title")}
            </Button>
            <Button variant="outline" disabled={!ready} onClick={() => setImporting(true)}>
              <FileArrowUp weight="duotone" aria-hidden="true" />
              {t("import.open")}
            </Button>
            <Button variant="primary" disabled={!ready} onClick={() => setAdding(true)}>
              <Plus weight="bold" aria-hidden="true" />
              {t("operation.add")}
            </Button>
          </div>
        }
      />
      {failed && !ready && (
        <LoadFailure
          error={failed}
          onRetry={() => void Promise.all([list.refetch(), book.refetch()])}
        />
      )}
      {!ready && !failed && <Skeleton label={t("loading")} />}
      {ready && (
        <>
          <Filters
            filter={filter}
            month={month}
            current={monthOf(book.data.today)}
            book={book.data}
            onChange={narrow}
          />
          <OperationList
            list={list.data}
            today={book.data.today}
            narrowed={filter.kind !== "all" || !!(filter.account || filter.category || filter.q)}
            loadingMore={list.isPlaceholderData}
            onOpen={linked.open}
            onMore={() => setShown(shown + PAGE_SIZE)}
            onAdd={() => setAdding(true)}
          />
          <OperationWindow
            editing={editing}
            book={book.data}
            onClose={() => (adding ? setAdding(false) : linked.close())}
          />
          <ImportDialog open={importing} book={book.data} onClose={() => setImporting(false)} />
          <CategoriesDialog open={sorting} book={book.data} onClose={() => setSorting(false)} />
        </>
      )}
    </Page>
  );
}
