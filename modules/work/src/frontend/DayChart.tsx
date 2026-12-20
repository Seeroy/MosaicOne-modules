import { useLocale, useT } from "@mosaic/sdk/frontend";
import { UiSchema } from "@mosaic/ui/components/ui-schema/render";
import { toHours } from "../duration.ts";
import { formatDay } from "./period.ts";
import type { Report } from "./work-api.ts";

/** Hours of each day as bars, drawn by the chart of the hub */
export function DayChart({ report }: { report: Report }) {
  const t = useT();
  const locale = useLocale();
  const month = report.days.length > 7;
  return (
    <UiSchema
      options={{ locale }}
      schema={{
        type: "chart",
        kind: "bar",
        label: t("report.byDay"),
        values: report.days.map((day) => toHours(day.minutes)),
        labels: report.days.map((day) =>
          formatDay(day.date, locale, month ? { day: "numeric" } : { weekday: "short" }),
        ),
      }}
    />
  );
}
