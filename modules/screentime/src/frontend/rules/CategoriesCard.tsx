import { useLastOpened, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus, Tag } from "@phosphor-icons/react";
import { useState } from "react";
import type { SettingsView } from "../../shared/contract.ts";
import { MAX_CATEGORIES } from "../../shared/limits.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { CategoryDialog } from "./CategoryDialog.tsx";
import { CategoryLine } from "./CategoryLine.tsx";

type Editing = SettingsView["categories"][number] | "new";

export function CategoriesCard({ settings }: { settings: SettingsView }) {
  const t = useT();
  const [editing, setEditing] = useState<Editing | null>(null);
  const shown = useLastOpened(editing);
  return (
    <SectionCard
      icon={Tag}
      title={t("categories.title")}
      actions={
        <Button
          variant="ghost"
          size="sm"
          disabled={settings.categories.length >= MAX_CATEGORIES}
          onClick={() => setEditing("new")}
        >
          <Plus weight="bold" aria-hidden="true" />
          {t("categories.add")}
        </Button>
      }
    >
      {settings.categories.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">{t("categories.none")}</p>
      ) : (
        <ul className="divide-border flex flex-col divide-y">
          {settings.categories.map((category) => (
            <CategoryLine
              key={category.id}
              category={category}
              rules={settings.rules.filter((rule) => rule.categoryId === category.id).length}
              onOpen={() => setEditing(category)}
            />
          ))}
        </ul>
      )}
      {shown && (
        <CategoryDialog
          key={shown.opening}
          open={editing !== null}
          category={shown.value === "new" ? undefined : shown.value}
          onClose={() => setEditing(null)}
        />
      )}
    </SectionCard>
  );
}
