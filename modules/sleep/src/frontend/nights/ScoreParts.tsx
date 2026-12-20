import { useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import type { ScoreView } from "../../shared/contract.ts";
import { ScorePartRow } from "./ScorePartRow.tsx";

/** How the score came about, folded away until asked for */
export function ScoreParts({ quality }: { quality: ScoreView }) {
  const t = useT();
  return (
    <Disclosure title={t("score.how")} titleClassName="text-muted-foreground text-xs">
      <div className="flex flex-col gap-3">
        <ul className="grid gap-3 sm:grid-cols-2">
          {quality.parts.map((part) => (
            <ScorePartRow key={part.key} part={part} />
          ))}
        </ul>
        {quality.missing.length > 0 && (
          <p className="text-muted-foreground text-xs">
            {t("score.missing", {
              parts: quality.missing.map((key) => t(`score.part.${key}`)).join(", "),
            })}
          </p>
        )}
        <p className="text-muted-foreground text-xs">{t("score.formula")}</p>
      </div>
    </Disclosure>
  );
}
