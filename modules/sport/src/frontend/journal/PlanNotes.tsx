import { useT } from "@mosaic/sdk/frontend";
import { CalendarSlash, TrendUp, Warning } from "@phosphor-icons/react";
import type { Proposal } from "../../shared/contract.ts";

/** what the owner should know before saving: what did not fit, a jump in load, an unread calendar */
export function PlanNotes({ proposal }: { proposal: Proposal }) {
  const t = useT();
  const { load, unplaced, calendarRead } = proposal;
  const notes = [
    ...(calendarRead ? [] : [{ icon: CalendarSlash, text: t("plan.noCalendar") }]),
    ...(load.spike && load.usual !== null
      ? [{ icon: TrendUp, text: t("plan.spike", { planned: load.planned, usual: load.usual }) }]
      : []),
    ...unplaced.map((item) => ({
      icon: Warning,
      text: t(`plan.unplaced.${item.reason}`, { name: item.title }),
    })),
  ];
  if (notes.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1.5">
      {notes.map(({ icon: IconComponent, text }, index) => (
        // two sessions of one name may both stay without a day
        // oxlint-disable-next-line react/no-array-index-key
        <li key={`${index}/${text}`} className="text-warn flex items-start gap-2 text-[13px]">
          <IconComponent weight="duotone" className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {text}
        </li>
      ))}
    </ul>
  );
}
