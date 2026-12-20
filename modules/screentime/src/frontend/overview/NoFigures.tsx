import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Camera, ChartBar, PencilSimple, Tag } from "@phosphor-icons/react";

const STEPS = [
  { key: "shot", icon: Camera },
  { key: "sort", icon: Tag },
  { key: "see", icon: ChartBar },
] as const;

/** The screen before the first figures: what to do and what will come of it */
export function NoFigures({ onWrite }: { onWrite: () => void }) {
  const t = useT();
  return (
    <Card className="items-center gap-5 px-6 py-10 text-center">
      <h2 className="text-lg font-semibold">{t("start.title")}</h2>
      <p className="text-muted-foreground max-w-prose text-sm">{t("start.text")}</p>
      <ol className="grid w-full gap-3 sm:grid-cols-3">
        {STEPS.map(({ key, icon: Mark }) => (
          <li
            key={key}
            className="bg-surface-warm rounded-control flex flex-col items-center gap-2 p-4"
          >
            <Mark weight="duotone" className="text-accent-text size-7" aria-hidden="true" />
            <p className="text-[13px] font-medium">{t(`start.${key}.title`)}</p>
            <p className="text-muted-foreground text-xs">{t(`start.${key}.text`)}</p>
          </li>
        ))}
      </ol>
      <Button variant="outline" onClick={onWrite}>
        <PencilSimple weight="duotone" aria-hidden="true" />
        {t("day.write")}
      </Button>
    </Card>
  );
}
