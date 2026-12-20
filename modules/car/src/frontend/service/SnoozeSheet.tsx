import { useT, useToast } from "@mosaic/sdk/frontend";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { CalendarBlank, CalendarDots, CalendarPlus } from "@phosphor-icons/react";
import type { ReminderView } from "../../shared/contract.ts";
import { SNOOZE_DAYS } from "../../shared/input.ts";
import { useSave } from "../api/use-save.ts";
import { Problem } from "../common/Problem.tsx";

const ICONS = { 7: CalendarBlank, 14: CalendarDots, 30: CalendarPlus } as const;

/** three ways to keep a reminder quiet */
export function SnoozeSheet({
  reminder,
  onClose,
}: {
  reminder: ReminderView;
  onClose: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const save = useSave("/reminder/snooze");
  return (
    <FormSheet title={t("service.snoozeTitle")} tall={false} onClose={onClose}>
      <ListCard>
        {SNOOZE_DAYS.map((days) => {
          const Icon = ICONS[days];
          return (
            <ListRow
              key={days}
              lead={
                <Icon weight="duotone" className="text-accent-text size-5" aria-hidden="true" />
              }
              title={t(`service.snooze${days}`)}
              chevron
              onClick={() =>
                save.mutate(
                  { id: reminder.id, days },
                  {
                    onSuccess: () => {
                      toast.show(t(`service.snoozed${days}`));
                      onClose();
                    },
                  },
                )
              }
            />
          );
        })}
      </ListCard>
      {save.error !== null && <Problem error={save.error} />}
    </FormSheet>
  );
}
