import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { CarView } from "../../shared/contract.ts";
import { NewRecordDialog } from "../journal/NewRecordDialog.tsx";
import { AddChoices } from "./AddChoices.tsx";
import type { Choice } from "./choice.ts";

/** the one button of adding: every kind of record, and the assistant */
export function AddSheet({ car, compact = false }: { car: CarView; compact?: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState<Choice | null>(null);
  return (
    <>
      <Button
        variant="primary"
        {...(compact && { className: "max-sm:size-11 max-sm:px-0" })}
        onClick={() => setOpen(true)}
      >
        <Plus weight="bold" aria-hidden="true" />
        <span className={compact ? "max-sm:sr-only" : undefined}>{t("add.button")}</span>
      </Button>
      {open && (
        <AddChoices
          car={car}
          onClose={() => setOpen(false)}
          onPick={(choice) => {
            setOpen(false);
            setAdding(choice);
          }}
        />
      )}
      {adding && <NewRecordDialog {...adding} car={car.id} onClose={() => setAdding(null)} />}
    </>
  );
}
