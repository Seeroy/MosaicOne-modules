import { useAction, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Camera, Plus, ShieldPlus } from "@phosphor-icons/react";
import type { PolicyKind } from "../../shared/kinds.ts";

/** a kind of cover the car lacks: add it by hand or send the assistant a photo of it */
export function NoPolicy({
  kind,
  car,
  onAdd,
}: {
  kind: PolicyKind;
  car: string;
  onAdd: () => void;
}) {
  const t = useT();
  const { run } = useAction();
  const name = t(`policyKinds.${kind}`);
  return (
    <Card className="items-center gap-3 px-5 py-7 text-center">
      <IconTile icon={ShieldPlus} tone="success" size="lg" />
      <p className="text-[17px] font-semibold">{t("insurance.noPolicy", { kind: name })}</p>
      <p className="text-muted-foreground max-w-prose text-[13px]">{t("insurance.empty")}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={onAdd}>
          <Plus weight="bold" aria-hidden="true" />
          {t("insurance.add")}
        </Button>
        <Button
          variant="ghost"
          onClick={() => void run({ ask: t("insurance.photoAsk", { kind: name, car }) })}
        >
          <Camera weight="duotone" aria-hidden="true" />
          {t("insurance.photo")}
        </Button>
      </div>
    </Card>
  );
}
