import { useLastOpened, useLocale, useT } from "@mosaic/sdk/frontend";
import { BarcodeField } from "../add/BarcodeField.tsx";
import { PanelDialog } from "../common/PanelDialog.tsx";
import { type Chosen } from "../editor/found-item.ts";
import type { Opened } from "./opened.ts";
import { blankProduct, formOfFound } from "./product-form.ts";
import { ProductDialog } from "./ProductDialog.tsx";
import { ProductWindow } from "./ProductWindow.tsx";

export function ProductsWindow({
  opened,
  onOpen,
  onSaved,
  onClose,
}: {
  opened: Opened | null;
  onOpen: (next: Opened) => void;
  onSaved: (id: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const shown = useLastOpened(opened);
  if (!shown) return null;
  const { value, opening } = shown;
  const common = { open: opened !== null, onClose };
  const picked = (chosen: Chosen): void => {
    if ("own" in chosen) onSaved(chosen.own.id);
    else onOpen({ kind: "new", initial: formOfFound(chosen.found, locale) });
  };
  switch (value.kind) {
    case "new":
      return <ProductDialog key={opening} {...common} id={undefined} initial={value.initial} />;
    case "saved":
      return <ProductWindow key={opening} {...common} id={value.id} />;
    case "barcode":
      return (
        <PanelDialog key={opening} {...common} title={t("barcode.title")}>
          <BarcodeField
            onPick={picked}
            onUnknown={(code) => onOpen({ kind: "new", initial: blankProduct("food", code) })}
          />
        </PanelDialog>
      );
    default:
      return value satisfies never;
  }
}
