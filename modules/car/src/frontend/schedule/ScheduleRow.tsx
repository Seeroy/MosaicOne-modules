import { useLocale, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListRow } from "@mosaic/ui/components/list-row";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Bell } from "@phosphor-icons/react";
import type { ScheduleView } from "../../shared/contract.ts";
import { dayText, number } from "../common/format.ts";
import { jobIcon } from "../common/job-icon.ts";
import { useInterval } from "../common/use-interval.ts";

export function ScheduleRow({ line, kmPerDay }: { line: ScheduleView; kmPerDay: number | null }) {
  const t = useT();
  const locale = useLocale();
  const interval = useInterval();
  const days = line.intervalKm !== null && kmPerDay ? Math.round(line.intervalKm / kmPerDay) : null;
  const done = [
    line.lastDoneOn === null ? "" : dayText(line.lastDoneOn, locale),
    line.lastDoneOdometer === null
      ? ""
      : t("units.km", { n: number(line.lastDoneOdometer, locale) }),
  ].filter(Boolean);
  const lines = [
    [interval(line), days === null ? "" : t("schedule.byRun", { n: number(days, locale) })]
      .filter(Boolean)
      .join(", "),
    done.length === 0 ? "" : t("schedule.done", { when: done.join(", ") }),
    line.note ?? "",
  ].filter(Boolean);
  return (
    <ListRow
      wrap
      lead={<IconTile icon={jobIcon(line.title)} tone="muted" />}
      title={line.title}
      note={lines.map((text) => (
        <span key={text} className="block">
          {text}
        </span>
      ))}
      end={
        line.reminded && (
          <Badge variant="outline" className="text-success">
            <Bell weight="fill" aria-hidden="true" />
            <span aria-hidden="true">{t("schedule.hasShort")}</span>
            <span className="sr-only">{t("schedule.has")}</span>
          </Badge>
        )
      }
    />
  );
}
