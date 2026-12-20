import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Tag } from "@phosphor-icons/react";
import type { CategoryView } from "../../shared/contract.ts";
import { useSend } from "../api/use-send.ts";

/** Puts an app into a category by a rule of its exact name, which recounts the past as well */
export function CategoryPicker({
  app,
  categoryId,
  categories,
}: {
  app: string;
  categoryId: string | null;
  categories: readonly CategoryView[];
}) {
  const t = useT();
  const { send, busy } = useSend();
  return (
    <SelectField
      className="w-40"
      icon={Tag}
      aria-label={t("apps.category", { app })}
      placeholder={t("apps.pick")}
      disabled={busy}
      value={categoryId}
      options={categories.map((category) => ({ value: category.id, label: category.name }))}
      onValueChange={(next) =>
        void send({
          method: "PUT",
          path: "/rule",
          body: { pattern: app, match: "exact", categoryId: next },
        })
      }
    />
  );
}
