import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus, Ticket } from "@phosphor-icons/react";
import { EmptyNote } from "../common/EmptyNote.tsx";

export function GymOffer({ onAdd }: { onAdd: () => void }) {
  const t = useT();
  return (
    <EmptyNote
      icon={Ticket}
      title={t("gym.pass.empty")}
      text={t("gym.pass.emptyText")}
      action={
        <Button variant="secondary" onClick={onAdd}>
          <Plus weight="bold" aria-hidden="true" />
          {t("gym.pass.add")}
        </Button>
      }
    />
  );
}
