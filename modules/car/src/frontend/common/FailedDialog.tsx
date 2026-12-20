import { useT } from "@mosaic/sdk/frontend";
import { Dialog, DialogContent, DialogTitle } from "@mosaic/ui/components/ui/dialog";
import { LoadFailure } from "./LoadFailure.tsx";

/** What opens instead of a thing that is not there or could not be read */
export function FailedDialog({
  error,
  onRetry,
  onClose,
}: {
  error: unknown;
  onRetry: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex flex-col gap-4 sm:max-w-lg">
        <DialogTitle>{t("screen.title")}</DialogTitle>
        <LoadFailure error={error} onRetry={onRetry} />
      </DialogContent>
    </Dialog>
  );
}
