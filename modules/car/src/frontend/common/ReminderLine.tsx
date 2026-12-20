import { useLocale, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListRow } from "@mosaic/ui/components/list-row";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { Clock } from "@phosphor-icons/react";
import type { ReminderView } from "../../shared/contract.ts";
import { dayText, number } from "./format.ts";
import { jobIcon } from "./job-icon.ts";
import { reminderTone } from "./state-tones.ts";
import { useDueWords } from "./use-due-words.ts";

/** a job to come: its sign, what is left, how far through the interval it is and between what */
export function ReminderLine({
  reminder,
  onOpen,
}: {
  reminder: ReminderView;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const due = useDueWords();
  const tone = reminderTone(reminder);
  const km = (value: number) => t("units.km", { n: number(value, locale) });
  const from =
    reminder.lastDoneOdometer !== null
      ? km(reminder.lastDoneOdometer)
      : reminder.lastDoneOn
        ? dayText(reminder.lastDoneOn, locale)
        : "";
  const until =
    reminder.dueOdometer !== null
      ? km(reminder.dueOdometer)
      : reminder.dueOn
        ? dayText(reminder.dueOn, locale)
        : "";
  return (
    <ListRow
      lead={<IconTile icon={jobIcon(reminder.title)} tone={tone.tile} />}
      title={reminder.title}
      note={reminder.active ? due(reminder) : t("reminders.off")}
      end={
        reminder.active &&
        (reminder.snoozedUntil !== null ? (
          <Badge variant="outline">
            <Clock weight="duotone" aria-hidden="true" />
            {t("service.snoozedBadge")}
          </Badge>
        ) : (
          reminder.state !== "ok" && (
            <Badge variant="outline" className={tone.text}>
              {t(`dueStates.${reminder.state}`)}
            </Badge>
          )
        ))
      }
      chevron
      onClick={() => onOpen(reminder.id)}
    >
      <span className="flex flex-col gap-1.5">
        <Progress
          aria-hidden="true"
          value={Math.round(reminder.progress * 100)}
          indicatorClassName={tone.fill}
        />
        {(from || until) && (
          <span className="text-meta flex justify-between gap-3 text-xs tabular-nums">
            <span>{from}</span>
            <span>{until && t("reminders.until", { when: until })}</span>
          </span>
        )}
      </span>
    </ListRow>
  );
}
