import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { PencilSimple, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { PolicyView } from "../../shared/insurance-contract.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { AttachedFiles } from "../common/AttachedFiles.tsx";
import { PolicyCard } from "./PolicyCard.tsx";
import { PolicyDialog } from "./PolicyDialog.tsx";
import { PolicyFacts } from "./PolicyFacts.tsx";

export function PolicyBody({
  car,
  policy,
  drivers,
  currency,
}: {
  car: string;
  policy: PolicyView;
  drivers: readonly string[];
  currency: string;
}) {
  const t = useT();
  const { act, busy } = useCarAction();
  const [editing, setEditing] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <PolicyCard policy={policy} />
      <PolicyFacts policy={policy} currency={currency} />
      <AttachedFiles
        id={policy.id}
        files={policy.files}
        title={t("files.policyTitle")}
        upload="/policy/file"
      />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11" onClick={() => setEditing(true)}>
          <PencilSimple weight="duotone" aria-hidden="true" />
          {t("insurance.change")}
        </Button>
        <Button
          variant="destructive"
          className="h-11"
          disabled={busy}
          onClick={() => void act("car.remove_policy", { id: policy.id })}
        >
          <Trash weight="duotone" aria-hidden="true" />
          {t("delete")}
        </Button>
      </div>
      {editing && (
        <PolicyDialog
          car={car}
          kind={policy.kind}
          policy={policy}
          drivers={drivers}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
