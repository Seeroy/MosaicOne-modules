import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { PanelDialog } from "./PanelDialog.tsx";

export function MissingRecord({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <PanelDialog open={open} title={t("errors.FOOD_NOT_FOUND.title")} onClose={onClose}>
      <p className="text-muted-foreground text-sm">{t("errors.FOOD_NOT_FOUND.explanation")}</p>
      <Button variant="outline" onClick={onClose} className="self-start">
        {t("back")}
      </Button>
    </PanelDialog>
  );
}
