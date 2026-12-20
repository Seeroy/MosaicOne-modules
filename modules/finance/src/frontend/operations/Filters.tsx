import { useT } from "@mosaic/sdk/frontend";
import { SearchField } from "@mosaic/ui/components/search-field";
import { Segmented } from "@mosaic/ui/components/segmented";
import { SelectField } from "@mosaic/ui/components/select-field";
import {
  ArrowDownLeft,
  ArrowsLeftRight,
  ArrowUpRight,
  Rows,
  Tag,
  Wallet,
} from "@phosphor-icons/react";
import type { Book } from "../../shared/contract.ts";
import { MAX_MERCHANT } from "../../shared/limits.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";
import { MonthSwitcher } from "../common/MonthSwitcher.tsx";
import type { Filter } from "./filter.ts";
import { NONE } from "./operation-draft.ts";

const ANY = "any";

export function Filters({
  filter,
  month,
  current,
  book,
  onChange,
}: {
  filter: Filter;
  month: string;
  current: string;
  book: Book;
  onChange: (patch: Partial<Filter>) => void;
}) {
  const t = useT();
  const kinds = [
    { value: "all", label: t("kind.all"), icon: Rows },
    { value: "expense", label: t("kind.expenses"), icon: ArrowUpRight },
    { value: "income", label: t("kind.incomes"), icon: ArrowDownLeft },
    { value: "transfer", label: t("kind.transfers"), icon: ArrowsLeftRight },
  ] as const;
  const accounts = [
    { value: ANY, label: t("filters.anyAccount"), icon: Wallet },
    ...book.accounts.map((item) => ({ value: item.id, label: item.name })),
  ];
  const categories = [
    { value: ANY, label: t("filters.anyCategory"), icon: Tag },
    { value: NONE, label: t("noCategory") },
    ...book.categories.map((item) => ({
      value: item.id,
      label: item.name,
      icon: CATEGORY_ICON[item.icon],
    })),
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={t("fields.kind")}
          options={kinds}
          value={filter.kind}
          onChange={(kind) => onChange({ kind })}
        />
        {filter.q.trim() ? (
          <p className="text-muted-foreground text-[13px]">{t("filters.allTime")}</p>
        ) : (
          <MonthSwitcher
            month={month}
            current={current}
            onChange={(next) => onChange({ month: next })}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <SearchField
          value={filter.q}
          label={t("filters.search")}
          onChange={(q) => onChange({ q: q.slice(0, MAX_MERCHANT) })}
          className="min-w-52"
        />
        <SelectField
          aria-label={t("fields.account")}
          options={accounts}
          value={filter.account || ANY}
          onValueChange={(next) => onChange({ account: next === ANY ? "" : next })}
          className="w-auto min-w-44"
        />
        <SelectField
          aria-label={t("fields.category")}
          options={categories}
          value={filter.category || ANY}
          onValueChange={(next) => onChange({ category: next === ANY ? "" : next })}
          className="w-auto min-w-44"
        />
      </div>
    </div>
  );
}
