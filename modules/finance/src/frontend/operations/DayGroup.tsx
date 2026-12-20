import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { shiftDay } from "../../shared/days.ts";
import { longDay, money } from "../common/format.ts";
import type { Day } from "./by-day.ts";
import { OperationRow } from "./OperationRow.tsx";

export function DayGroup({
  day,
  today,
  onOpen,
}: {
  day: Day;
  today: string;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const title =
    day.date === today
      ? t("today")
      : day.date === shiftDay(today, -1)
        ? t("yesterday")
        : longDay(day.date, locale);
  return (
    <Card className="gap-1 p-3">
      <header className="border-border flex justify-between gap-2 border-b border-dashed px-1 pb-2">
        <h2 className="text-muted-foreground font-mono text-xs">{title}</h2>
        <p className="text-muted-foreground font-mono text-xs tabular-nums">
          {day.spent.map((item) => `−${money(item.amount, item.currency, locale)}`).join(", ")}
        </p>
      </header>
      <ul className="flex flex-col">
        {day.operations.map((operation) => (
          <li key={operation.id}>
            <OperationRow operation={operation} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
