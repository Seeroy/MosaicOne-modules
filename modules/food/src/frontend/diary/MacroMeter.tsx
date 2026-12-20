import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { numberText } from "../../shared/format.ts";

// a tenth over a goal is inside the precision of any diary
const SLACK = 1.1;

export function MacroMeter({
  name,
  eaten,
  goal,
}: {
  name: string;
  eaten: number;
  goal: number | null;
}) {
  const t = useT();
  const locale = useLocale();
  const value = numberText(Math.round(eaten), locale);
  const over = goal !== null && eaten > goal * SLACK;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="text-muted-foreground text-xs">{name}</p>
      <p className="font-mono text-lg leading-none font-medium whitespace-nowrap tabular-nums">
        {value}
        <span className="text-meta text-xs">
          {goal === null ? ` ${t("unit.g")}` : ` / ${goal} ${t("unit.g")}`}
        </span>
      </p>
      {goal !== null && (
        <Progress
          meter
          value={eaten}
          max={goal}
          label={`${name}: ${t("unit.of", { done: value, goal })}`}
          indicatorClassName={over ? "bg-warn" : "bg-chart"}
        />
      )}
      {over && <p className="text-warn text-[11px]">{t("day.aboveGoal")}</p>}
    </div>
  );
}
