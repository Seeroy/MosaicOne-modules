import { useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { confirmDialog } from "@mosaic/ui/modals";
import { Tag, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { CategoryView } from "../../shared/contract.ts";
import type { Color } from "../../shared/kinds.ts";
import { MAX_CATEGORY_NAME } from "../../shared/limits.ts";
import { useSend } from "../api/use-send.ts";
import { ColorChoice } from "./ColorChoice.tsx";

export function CategoryDialog({
  open,
  category,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  category: CategoryView | undefined;
  onClose: () => void;
}) {
  const t = useT();
  const { send, busy } = useSend();
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState<Color>(category?.color ?? "car");
  const changed = name !== (category?.name ?? "") || color !== (category?.color ?? "car");

  const save = async (): Promise<void> => {
    const done = await send({
      method: "PUT",
      path: "/category",
      body: { ...(category && { id: category.id }), name: name.trim(), color },
      done: "categories.saved",
    });
    if (done) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    const agreed = await confirmDialog({
      title: t("categories.removeTitle", { name: category?.name ?? "" }),
      description: t("categories.removeText"),
      destructive: true,
    });
    if (!agreed) return;
    const done = await send({
      method: "DELETE",
      path: "/category",
      query: { id },
      done: "categories.removed",
    });
    if (done) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={name}
      onClose={onClose}
      mark={
        <EditorMark>
          <Tag weight="duotone" />
        </EditorMark>
      }
      label={category ? t("categories.edit") : t("categories.new")}
      dirty={changed}
      saving={busy}
      canSave={name.trim() !== "" && changed}
      onSave={() => void save()}
      actions={
        category && (
          <Tooltip content={t("categories.remove")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("categories.remove")}
              disabled={busy}
              onClick={() => void remove(category.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={name}
        maxLength={MAX_CATEGORY_NAME}
        placeholder={t("categories.name")}
        aria-label={t("categories.name")}
        onChange={(event) => setName(event.target.value)}
        className={editorTitle}
      />
      <ColorChoice value={color} onChange={setColor} />
    </EditorDialog>
  );
}
