import { useT } from "@mosaic/sdk/frontend";
import { DateRangeField } from "@mosaic/ui/components/date-range-field";
import { Segmented } from "@mosaic/ui/components/segmented";
import { periodIcon } from "./period-icons.ts";
import type { Chosen, usePeriod } from "./use-period.ts";

/** the segments of the periods and, for picked days, the two dates */
export function PeriodFilter<Value extends string>({
  values,
  state,
  words,
  fallback,
}: {
  values: ReadonlyArray<Chosen<Value>>;
  state: ReturnType<typeof usePeriod<Value>>;
  words: string;
  /** lit while nothing is picked and the hub decides */
  fallback?: Chosen<Value>;
}) {
  const t = useT();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Segmented
        label={t("period")}
        value={state.period || fallback || state.period}
        onChange={state.setPeriod}
        options={values.map((value) => ({
          value,
          label: t(`${words}.${value}`),
          icon: periodIcon(value),
        }))}
      />
      {state.period === "dates" && (
        <DateRangeField
          label={t(`${words}.dates`)}
          value={state.range}
          onChange={state.setRange}
          className="max-w-sm"
        />
      )}
    </div>
  );
}
