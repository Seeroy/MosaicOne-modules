import { useT } from "@mosaic/sdk/frontend";
import { usePace } from "../api/use-screens.ts";
import { Loaded } from "../common/Loaded.tsx";
import { PeriodFilter } from "../common/PeriodFilter.tsx";
import { usePeriod } from "../common/use-period.ts";
import { PaceChart } from "./PaceChart.tsx";
import { PaceFigures } from "./PaceFigures.tsx";

const WINDOWS = ["month", "quarter", "year", "all", "dates"] as const;

export function PaceBoard({ car }: { car: string }) {
  const t = useT();
  // empty until picked, the settings of the module decide
  const period = usePeriod<(typeof WINDOWS)[number] | "">("window", "");
  const pace = usePace({ ...period.query, car });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PeriodFilter
        values={WINDOWS}
        state={period}
        words="paceWindows"
        fallback={pace.data?.window ?? "quarter"}
      />
      <Loaded query={pace}>
        {(data) => (
          <>
            <PaceFigures data={data} />
            <PaceChart months={data.months} />
            <p className="text-meta px-1 text-xs">{t("pace.hint")}</p>
          </>
        )}
      </Loaded>
    </div>
  );
}
