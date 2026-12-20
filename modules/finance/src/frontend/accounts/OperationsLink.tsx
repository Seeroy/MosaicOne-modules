import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { useLeaveEditor } from "@mosaic/ui/components/editor-dialog";
import { Button } from "@mosaic/ui/components/ui/button";
import type { AccountView } from "../../shared/contract.ts";

export function OperationsLink({ account }: { account: AccountView }) {
  const t = useT();
  const navigate = useNavigate();
  const leave = useLeaveEditor();
  return (
    <Button
      variant="link"
      className="self-start px-0"
      onClick={() => leave(() => navigate(`/m/finance/operations?account=${account.id}`))}
    >
      {t("accounts.operations", { n: account.operations })}
    </Button>
  );
}
