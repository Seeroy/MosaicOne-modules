import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { confirmDialog } from "@mosaic/ui/modals";
import { Package, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { useSend } from "../api/use-send.ts";
import { ProblemNote } from "../editor/ProblemNote.tsx";
import { isChanged, type ProductForm, readProduct } from "./product-form.ts";
import { ProductFormFields } from "./ProductFormFields.tsx";

export function ProductDialog({
  open,
  id,
  initial,
  onClose,
}: {
  open: boolean;
  id: string | undefined;
  initial: ProductForm;
  onClose: () => void;
}) {
  const t = useT();
  const { send, busy } = useSend();
  const [base] = useState(initial);
  const [form, setForm] = useState(initial);
  const read = readProduct(form);
  // figures that came from a barcode are worth saving as they are
  const changed = isChanged(base, form) || (!id && base.name !== "");

  const save = async (): Promise<void> => {
    if (!read) return;
    const done = await send({
      method: "POST",
      path: "/product",
      body: { ...(id && { id }), fields: read },
      done: "product.saved",
    });
    if (done) onClose();
  };
  const remove = async (saved: string): Promise<void> => {
    const agreed = await confirmDialog({
      title: t("product.removeTitle"),
      description: t("product.removeText"),
      destructive: true,
    });
    if (!agreed) return;
    const done = await send({
      method: "DELETE",
      path: "/product",
      query: { id: saved },
      done: "product.removed",
    });
    if (done) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <Package weight="duotone" />
        </EditorMark>
      }
      label={id ? t("product.edit") : t("product.new")}
      dirty={changed}
      saving={busy}
      canSave={read !== null && changed}
      onSave={() => void save()}
      actions={
        id && (
          <Tooltip content={t("product.remove")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("product.remove")}
              disabled={busy}
              onClick={() => void remove(id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <ProductFormFields form={form} isNew={!id} onChange={setForm} />
      {!read && (changed || id) && <ProblemNote problem="product" />}
      {id && <RelatedRecords entity="product" id={id} />}
    </EditorDialog>
  );
}
