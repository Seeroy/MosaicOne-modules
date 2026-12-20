import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { MagicWand, Question } from "@phosphor-icons/react";
import type { CategoryView } from "../../shared/contract.ts";
import type { CategoryKind } from "../../shared/kinds.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";
import { AUTO, NONE } from "./operation-draft.ts";

export function CategorySelect({
  id,
  categories,
  kind,
  value,
  auto,
  onChange,
}: {
  id: string;
  categories: readonly CategoryView[];
  kind: CategoryKind;
  value: string;
  /** a new operation may leave the choice to the rules, a saved one may have none */
  auto: boolean;
  onChange: (value: string) => void;
}) {
  const t = useT();
  const first = auto
    ? { value: AUTO, label: t("categories.auto"), icon: MagicWand }
    : { value: NONE, label: t("noCategory"), icon: Question };
  const rest = categories
    .filter((item) => item.kind === kind && (!item.archived || item.id === value))
    .map((item) => ({ value: item.id, label: item.name, icon: CATEGORY_ICON[item.icon] }));
  return <SelectField id={id} options={[first, ...rest]} value={value} onValueChange={onChange} />;
}
