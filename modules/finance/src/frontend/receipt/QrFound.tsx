import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { QrCode, Sparkle } from "@phosphor-icons/react";
import type { ReceiptRead } from "../../shared/contract.ts";
import { money, shortDay } from "../common/format.ts";
import type { Found } from "./use-receipt.ts";

/** The code was read in the browser: its sum can be taken as it is, or the model asked for the rest */
export function QrFound({
  found,
  busy,
  onUse,
  onRefine,
}: {
  found: Found;
  busy: boolean;
  onUse: (read: ReceiptRead) => void;
  onRefine: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { draft } = found.read;
  const sum =
    draft.amount === null || draft.currency === null
      ? ""
      : money(draft.amount, draft.currency, locale);
  return (
    <div role="status" className="bg-accent-soft rounded-control flex flex-col gap-3 p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <QrCode weight="duotone" className="text-accent-text size-5" aria-hidden="true" />
        {t("receipt.found", { sum, day: shortDay(draft.date, locale) })}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={busy} onClick={() => onUse(found.read)}>
          {t("receipt.use")}
        </Button>
        <Button variant="outline" disabled={busy} onClick={onRefine}>
          <Sparkle weight="duotone" aria-hidden="true" />
          {t("receipt.refine")}
        </Button>
      </div>
    </div>
  );
}
