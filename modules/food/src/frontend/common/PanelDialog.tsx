import { Dialog, DialogContent, DialogTitle } from "@mosaic/ui/components/ui/dialog";
import type { ReactNode } from "react";

/** A window of tools rather than of one record: it has a heading and closes without asking */
export function PanelDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent tall className="flex flex-col gap-4 overflow-y-auto sm:max-w-lg">
        <DialogTitle>{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
