import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { CheckCircle, Clock, PencilSimple, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { ReminderView } from "../../shared/contract.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { useQuickSave } from "../api/use-save.ts";
import { ReminderDialog } from "./ReminderDialog.tsx";
import { SnoozeSheet } from "./SnoozeSheet.tsx";

export function ReminderActions({
  car,
  reminder,
  onGone,
}: {
  car: string;
  reminder: ReminderView;
  onGone: () => void;
}) {
  const t = useT();
  const done = useQuickSave("/reminder/done");
  const { act, busy } = useCarAction();
  const [editing, setEditing] = useState(false);
  const [snoozing, setSnoozing] = useState(false);
  const remove = async (): Promise<void> => {
    if (await act("car.remove_reminder", { id: reminder.id })) onGone();
  };
  return (
    <div className="grid grid-cols-3 gap-2">
      <Button
        variant="primary"
        className="col-span-3 h-12"
        loading={done.busy}
        onClick={() => done.run({ id: reminder.id })}
      >
        <CheckCircle weight="bold" aria-hidden="true" />
        {t("service.doneToday")}
      </Button>
      <Button variant="outline" className="h-11" onClick={() => setSnoozing(true)}>
        <Clock weight="duotone" aria-hidden="true" />
        {t("service.snooze")}
      </Button>
      <Button variant="outline" className="h-11" onClick={() => setEditing(true)}>
        <PencilSimple weight="duotone" aria-hidden="true" />
        {t("service.change")}
      </Button>
      <Button variant="destructive" className="h-11" disabled={busy} onClick={() => void remove()}>
        <Trash weight="duotone" aria-hidden="true" />
        {t("delete")}
      </Button>
      {snoozing && <SnoozeSheet reminder={reminder} onClose={() => setSnoozing(false)} />}
      {editing && (
        <ReminderDialog car={car} reminder={reminder} onClose={() => setEditing(false)} />
      )}
    </div>
  );
}
