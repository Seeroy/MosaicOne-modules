import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowsMerge } from "@phosphor-icons/react";
import { useState } from "react";
import type { ExerciseDetail } from "../../shared/contract.ts";

/** another name of the same exercise is moved into this one; the hub asks before it happens */
export function MergeField({
  others,
  busy,
  onMerge,
}: {
  others: ExerciseDetail["others"];
  busy: boolean;
  onMerge: (from: string) => void;
}) {
  const t = useT();
  const [from, setFrom] = useState<string | null>(null);
  return (
    <section className="border-border flex flex-col gap-2 border-t pt-4">
      <h3 className="text-sm font-semibold">{t("exercise.merge")}</h3>
      <p className="text-muted-foreground text-[13px]">{t("exercise.mergeHint")}</p>
      <div className="flex flex-wrap gap-2">
        <SelectField
          aria-label={t("exercise.mergeFrom")}
          placeholder={t("exercise.mergeFrom")}
          className="min-w-48 flex-1"
          value={from}
          onValueChange={setFrom}
          options={others.map((item) => ({ value: item.id, label: item.name }))}
        />
        <Button variant="outline" disabled={!from || busy} onClick={() => from && onMerge(from)}>
          <ArrowsMerge weight="duotone" aria-hidden="true" />
          {t("exercise.mergeDo")}
        </Button>
      </div>
    </section>
  );
}
