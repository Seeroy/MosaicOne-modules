import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowsMerge } from "@phosphor-icons/react";
import { useState } from "react";
import type { SubjectName } from "../../shared/contract.ts";

/** for one subject written down twice */
export function MergeField({
  others,
  disabled,
  onMerge,
}: {
  others: readonly SubjectName[];
  disabled: boolean;
  onMerge: (into: string) => void;
}) {
  const t = useT();
  const [into, setInto] = useState<string | null>(null);
  return (
    <div className="border-border flex flex-wrap items-center gap-2 border-t pt-4">
      <SelectField
        aria-label={t("subject.mergeInto")}
        placeholder={t("subject.mergeInto")}
        className="min-w-52 flex-1"
        value={into}
        onValueChange={setInto}
        options={others.map((other) => ({ value: other.id, label: other.name }))}
      />
      <Button variant="outline" disabled={disabled || !into} onClick={() => into && onMerge(into)}>
        <ArrowsMerge aria-hidden="true" />
        {t("subject.merge")}
      </Button>
    </div>
  );
}
