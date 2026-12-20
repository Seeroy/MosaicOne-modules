import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { Book } from "../../shared/contract.ts";
import { MAX_PATTERN } from "../../shared/limits.ts";
import { SwitchLine } from "../accounts/SwitchLine.tsx";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";

export function RuleForm({ book }: { book: Book }) {
  const t = useT();
  const { act, busy } = useFinanceAction();
  const [pattern, setPattern] = useState("");
  const [category, setCategory] = useState("");
  const [old, setOld] = useState(true);
  const options = book.categories
    .filter((item) => !item.archived)
    .map((item) => ({ value: item.id, label: item.name, icon: CATEGORY_ICON[item.icon] }));
  const ready = pattern.trim().length >= 2 && category !== "";
  const save = async (): Promise<void> => {
    if (!ready || busy) return;
    const input = { pattern: pattern.trim(), category, applyToUncategorized: old };
    if (await act("finance.save_rule", input)) {
      setPattern("");
      setCategory("");
    }
  };
  return (
    <form
      className="bg-surface-warm rounded-control flex flex-col gap-2 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="flex flex-wrap gap-2">
        <Input
          value={pattern}
          maxLength={MAX_PATTERN}
          placeholder={t("rules.pattern")}
          aria-label={t("rules.pattern")}
          onChange={(event) => setPattern(event.target.value)}
          className="min-w-36 flex-1"
        />
        <SelectField
          aria-label={t("fields.category")}
          options={options}
          value={category || null}
          placeholder={t("fields.category")}
          onValueChange={setCategory}
          className="w-auto min-w-44"
        />
      </div>
      <SwitchLine label={t("rules.applyOld")} checked={old} onChange={setOld} />
      <Button type="submit" className="self-start" loading={busy} disabled={!ready}>
        <Plus weight="bold" aria-hidden="true" />
        {t("rules.add")}
      </Button>
    </form>
  );
}
