import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { ListCard } from "@mosaic/ui/components/list-card";
import type { ReminderDetail } from "../../shared/screens-contract.ts";
import { Ring } from "../charts/Ring.tsx";
import { dayText, number } from "../common/format.ts";
import { reminderTone } from "../common/state-tones.ts";
import { useDueWords } from "../common/use-due-words.ts";
import { useInterval } from "../common/use-interval.ts";
import { FactRow } from "../journal/FactRow.tsx";
import { ReminderActions } from "./ReminderActions.tsx";

export function ReminderBoard({ detail }: { detail: ReminderDetail }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const due = useDueWords();
  const interval = useInterval();
  const { reminder, car } = detail;
  const km = (value: number | null) =>
    value === null ? "" : t("units.km", { n: number(value, locale) });
  const day = (value: string | null) => (value === null ? "" : dayText(value, locale));
  const percent = Math.round(reminder.progress * 100);
  const rows: ReadonlyArray<readonly [string, string]> = [
    [t("fields.lastDoneOn"), day(reminder.lastDoneOn)],
    [t("fields.lastDoneOdometer"), km(reminder.lastDoneOdometer)],
    [t("service.dueOdometer"), km(reminder.dueOdometer)],
    [t("service.dueOn"), day(reminder.dueOn)],
    [t("service.expectedOn"), day(reminder.expectedOn)],
    [t("service.snoozedUntil"), day(reminder.snoozedUntil)],
    [t("summary.odometer"), km(detail.odometer)],
  ];
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <Card className="items-center gap-3 p-6 text-center">
        <Ring
          share={reminder.progress}
          stroke={reminderTone(reminder).stroke}
          label={t("service.passed")}
          value={`${percent}%`}
        />
        <div className="flex flex-col gap-1">
          <p className="text-[17px] font-semibold">
            {reminder.active ? due(reminder) : t("reminders.off")}
          </p>
          <p className="text-muted-foreground text-sm">
            {t("service.every", { interval: interval(reminder) })}
          </p>
        </div>
      </Card>
      <ListCard>
        {rows.map(([label, value]) => value && <FactRow key={label} label={label} value={value} />)}
      </ListCard>
      <ReminderActions car={car.id} reminder={reminder} onGone={() => navigate("/m/car/service")} />
    </div>
  );
}
