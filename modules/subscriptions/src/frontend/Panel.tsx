import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@mosaic/ui/components/ui/dialog";
import { cn } from "@mosaic/ui/lib/utils";
import { X } from "@phosphor-icons/react";
import type { ReactNode } from "react";

/** a window with a head, a body that scrolls and a bar of actions; it closes without asking */
export function Panel({
  lead,
  title,
  subtitle,
  footer,
  onClose,
  children,
}: {
  lead?: ReactNode;
  title: string;
  subtitle?: string | undefined;
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        tall
        showCloseButton={false}
        className={cn(
          "flex flex-col gap-0 overflow-hidden p-0 sm:max-h-[calc(100dvh-4rem)] sm:max-w-xl",
        )}
      >
        <header className="flex shrink-0 items-center gap-3.5 px-5 pt-5 pb-4 sm:px-6">
          {lead}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <DialogTitle className="truncate pr-0 text-lg leading-tight">{title}</DialogTitle>
            {subtitle && <p className="text-muted-foreground truncate text-[13px]">{subtitle}</p>}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2 self-start"
            aria-label={t("close")}
            onClick={onClose}
          >
            <X />
          </Button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5 sm:px-6">
          {children}
        </div>
        {footer && (
          <footer className="border-border flex shrink-0 flex-wrap items-center gap-2 border-t px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </footer>
        )}
      </DialogContent>
    </Dialog>
  );
}
