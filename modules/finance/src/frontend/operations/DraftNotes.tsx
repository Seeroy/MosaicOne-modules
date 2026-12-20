import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { useLeaveEditor } from "@mosaic/ui/components/editor-dialog";
import { Button } from "@mosaic/ui/components/ui/button";
import { Info } from "@phosphor-icons/react";
import type { ReceiptRead } from "../../shared/contract.ts";

/** What the journal already knows about a receipt that was read */
export function DraftNotes({ read }: { read: ReceiptRead }) {
  const t = useT();
  const navigate = useNavigate();
  const leave = useLeaveEditor();
  const twin = read.sameReceipt ?? read.looksLike;
  if (!twin) return null;
  return (
    <div
      role="status"
      className="bg-accent-soft rounded-control flex flex-wrap items-center gap-2 px-3 py-2 text-[13px]"
    >
      <Info weight="duotone" className="text-accent-text size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        {t(read.sameReceipt ? "receipt.same" : "receipt.alike")}
      </span>
      <Button
        variant="link"
        size="sm"
        onClick={() => leave(() => navigate(`/m/finance/operations/${twin}`))}
      >
        {t("receipt.show")}
      </Button>
    </div>
  );
}
