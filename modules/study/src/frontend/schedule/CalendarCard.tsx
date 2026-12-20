import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { CalendarBlank } from "@phosphor-icons/react";
import type { Schedule } from "../../shared/contract.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { SectionCard } from "../common/SectionCard.tsx";

const NONE = "none";

/** the calendar of the hub whose events are the lessons */
export function CalendarCard({ schedule }: { schedule: Schedule }) {
  const t = useT();
  const navigate = useNavigate();
  const { act, busy } = useStudyAction();
  const known = schedule.calendars.some((calendar) => calendar.id === schedule.calendarId);
  return (
    <SectionCard
      icon={CalendarBlank}
      title={t("calendar.title")}
      actions={
        <Button variant="link" onClick={() => navigate("/calendar")}>
          {t("calendar.open")}
        </Button>
      }
    >
      <p className="text-muted-foreground text-[13px]">{t("calendar.text")}</p>
      <SelectField
        aria-label={t("calendar.title")}
        icon={CalendarBlank}
        disabled={busy}
        value={known && schedule.calendarId ? schedule.calendarId : NONE}
        onValueChange={(next) =>
          void act("study.set_calendar", { calendarId: next === NONE ? null : next })
        }
        options={[
          { value: NONE, label: t("calendar.none") },
          ...schedule.calendars.map((calendar) => ({ value: calendar.id, label: calendar.name })),
        ]}
      />
      {schedule.calendarId && !known && (
        <p role="alert" className="text-warn text-[13px]">
          {t("calendar.missing")}
        </p>
      )}
    </SectionCard>
  );
}
