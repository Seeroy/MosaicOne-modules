import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { Drop, Minus, Plus } from "@phosphor-icons/react";
import { WATER_STEP_ML } from "../../shared/limits.ts";
import { useSend } from "../api/use-send.ts";

export function WaterRow({
  date,
  water,
  goal,
}: {
  date: string;
  water: number;
  goal: number | null;
}) {
  const t = useT();
  const { send, busy } = useSend();
  const said = goal === null ? t("unit.mlOf", { n: water }) : t("water.of", { done: water, goal });
  return (
    <div className="border-border flex flex-wrap items-center gap-3 border-t pt-3">
      <Drop weight="duotone" className="text-mnt size-5 shrink-0" aria-hidden="true" />
      <div className="flex min-w-40 flex-1 flex-col gap-1.5">
        <p className="text-[13px]">
          {t("water.title")} <span className="font-mono tabular-nums">{said}</span>
        </p>
        {goal !== null && (
          <Progress
            meter
            value={water}
            max={goal}
            label={`${t("water.title")}: ${said}`}
            indicatorClassName="bg-mnt"
          />
        )}
      </div>
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("water.takeBack")}
          disabled={busy || water === 0}
          onClick={() => void send({ method: "DELETE", path: "/water", query: { date } })}
        >
          <Minus weight="bold" aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() =>
            void send({ method: "POST", path: "/water", body: { ml: WATER_STEP_ML, date } })
          }
        >
          <Plus weight="bold" aria-hidden="true" />
          {t("water.add", { n: WATER_STEP_ML })}
        </Button>
      </div>
    </div>
  );
}
