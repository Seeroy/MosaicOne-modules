import { Dialog, DialogContent, DialogTitle } from "@mosaic/ui/components/ui/dialog";
import { cn } from "@mosaic/ui/lib/utils";
import type { ReactNode } from "react";

/** A window of tools rather than of one record: it has a heading and closes without asking */
export function PanelDialog({
  open,
  title,
  wide = false,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        tall
        className={cn("flex flex-col gap-4 overflow-y-auto", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}
      >
        <DialogTitle>{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
