import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { MagicWand, Tag } from "@phosphor-icons/react";
import { useState } from "react";
import type { Book } from "../../shared/contract.ts";
import { PanelDialog } from "../common/PanelDialog.tsx";
import { CategoryList } from "./CategoryList.tsx";
import { RuleList } from "./RuleList.tsx";

type Tab = "categories" | "rules";

export function CategoriesDialog({
  open,
  book,
  onClose,
}: {
  open: boolean;
  book: Book;
  onClose: () => void;
}) {
  const t = useT();
  const [tab, setTab] = useState<Tab>("categories");
  const tabs = [
    { value: "categories", label: t("categories.title"), icon: Tag },
    { value: "rules", label: t("rules.title"), icon: MagicWand },
  ] as const;
  return (
    <PanelDialog open={open} title={t("categories.title")} onClose={onClose}>
      <Segmented label={t("categories.title")} options={tabs} value={tab} onChange={setTab} />
      {tab === "categories" ? <CategoryList book={book} /> : <RuleList book={book} />}
    </PanelDialog>
  );
}
