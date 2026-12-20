import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Eye, EyeSlash, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { CategoryView } from "../../shared/contract.ts";
import { type CategoryKind, CATEGORY_ICONS, isCategoryIcon } from "../../shared/kinds.ts";
import { MAX_NAME } from "../../shared/limits.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";

/** One category being named, in its place in the list */
export function CategoryEditor({
  category,
  kind,
  onDone,
}: {
  category: CategoryView | undefined;
  kind: CategoryKind;
  onDone: () => void;
}) {
  const t = useT();
  const { act, busy } = useFinanceAction();
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "other");
  const icons = CATEGORY_ICONS.map((value) => ({
    value,
    label: t(`icons.${value}`),
    icon: CATEGORY_ICON[value],
  }));
  const run = async (tool: string, input: object): Promise<void> => {
    if (await act(tool, input)) onDone();
  };
  const save = (): void => {
    if (name.trim() === "" || busy) return;
    // a name left as it was is not sent, so a built-in category keeps following the language
    const named = name.trim() === category?.name ? {} : { name: name.trim() };
    void run("finance.save_category", {
      ...(category ? { id: category.id } : { kind }),
      ...named,
      icon,
    });
  };
  return (
    <form
      className="bg-surface-warm rounded-control flex flex-col gap-2 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="flex flex-wrap gap-2">
        <Input
          value={name}
          maxLength={MAX_NAME}
          autoFocus
          placeholder={t("categories.name")}
          aria-label={t("categories.name")}
          onChange={(event) => setName(event.target.value)}
          className="min-w-36 flex-1"
        />
        <SelectField
          aria-label={t("categories.icon")}
          options={icons}
          value={icon}
          onValueChange={(value) => isCategoryIcon(value) && setIcon(value)}
          className="w-auto min-w-40"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {category && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() =>
                void run("finance.save_category", {
                  id: category.id,
                  archived: !category.archived,
                })
              }
            >
              {category.archived ? <Eye aria-hidden="true" /> : <EyeSlash aria-hidden="true" />}
              {t(category.archived ? "categories.show" : "categories.hide")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => void run("finance.remove_category", { id: category.id })}
            >
              <Trash aria-hidden="true" />
              {t("delete")}
            </Button>
          </>
        )}
        <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          loading={busy}
          disabled={name.trim() === ""}
        >
          {t("save")}
        </Button>
      </div>
    </form>
  );
}
