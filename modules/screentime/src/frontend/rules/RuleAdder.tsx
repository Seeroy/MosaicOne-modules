import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { BracketsAngle, Equals, Plus, Tag } from "@phosphor-icons/react";
import { type FormEvent, useState } from "react";
import type { CategoryView } from "../../shared/contract.ts";
import type { Match } from "../../shared/kinds.ts";
import { MAX_NAME } from "../../shared/limits.ts";
import { useSend } from "../api/use-send.ts";

export function RuleAdder({ categories }: { categories: readonly CategoryView[] }) {
  const t = useT();
  const { send, busy } = useSend();
  const [pattern, setPattern] = useState("");
  const [match, setMatch] = useState<Match>("contains");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const ready = pattern.trim() !== "" && categoryId !== null;

  const add = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!ready) return;
    const done = await send({
      method: "PUT",
      path: "/rule",
      body: { pattern: pattern.trim(), match, categoryId },
    });
    if (done) setPattern("");
  };

  return (
    <form onSubmit={(event) => void add(event)} className="flex flex-wrap items-center gap-2">
      <Input
        value={pattern}
        maxLength={MAX_NAME}
        placeholder={t("rule.pattern")}
        aria-label={t("rule.pattern")}
        onChange={(event) => setPattern(event.target.value)}
        className="min-w-44 flex-1"
      />
      <Segmented
        label={t("rule.match")}
        value={match}
        onChange={setMatch}
        options={[
          { value: "contains", label: t("rule.contains"), icon: BracketsAngle },
          { value: "exact", label: t("rule.exact"), icon: Equals },
        ]}
      />
      <SelectField
        className="w-40"
        icon={Tag}
        aria-label={t("rule.category")}
        placeholder={t("rule.category")}
        value={categoryId}
        options={categories.map((category) => ({ value: category.id, label: category.name }))}
        onValueChange={setCategoryId}
      />
      <Button type="submit" variant="secondary" loading={busy} disabled={!ready}>
        <Plus weight="bold" aria-hidden="true" />
        {t("rule.add")}
      </Button>
    </form>
  );
}
