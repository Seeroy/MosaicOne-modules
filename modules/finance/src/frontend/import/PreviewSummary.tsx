import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { ArrowDownLeft, ArrowUpRight } from "@phosphor-icons/react";
import { useState } from "react";
import type { Preview } from "../../shared/contract.ts";

/** The counts of a reading and what was left out of it, and why */
export function PreviewSummary({
  preview,
  onUnsigned,
}: {
  preview: Extract<Preview, { status: "rows" }>;
  onUnsigned: (kind: "expense" | "income") => void;
}) {
  const t = useT();
  const count = (state: string): number => preview.rows.filter((row) => row.state === state).length;
  const [kind, setKind] = useState<"expense" | "income">(() =>
    preview.rows.every((row) => row.kind === "income") ? "income" : "expense",
  );
  const kinds = [
    { value: "expense", label: t("kind.expenses"), icon: ArrowUpRight },
    { value: "income", label: t("kind.incomes"), icon: ArrowDownLeft },
  ] as const;
  const { failed, unreadable } = preview.skipped;
  return (
    <div role="status" className="flex flex-col gap-2 text-[13px]">
      <p className="font-medium">
        {t("import.found", { total: preview.rows.length, fresh: count("new") })}
      </p>
      <ul className="text-muted-foreground list-disc pl-5">
        {count("same") > 0 && <li>{t("import.sameCount", { n: count("same") })}</li>}
        {count("likely") > 0 && <li>{t("import.likelyCount", { n: count("likely") })}</li>}
        {count("foreign") > 0 && <li>{t("import.foreignCount", { n: count("foreign") })}</li>}
        {failed > 0 && <li>{t("import.failedCount", { n: failed })}</li>}
        {unreadable > 0 && <li>{t("import.unreadableCount", { n: unreadable })}</li>}
        {preview.rows.some((row) => row.moved) && <li>{t("import.movedHint")}</li>}
      </ul>
      {preview.unsigned && (
        <div className="bg-accent-soft rounded-control flex flex-wrap items-center gap-2 p-3">
          <p className="min-w-0 flex-1">{t("import.unsigned")}</p>
          <Segmented
            label={t("fields.kind")}
            options={kinds}
            value={kind}
            onChange={(next) => {
              setKind(next);
              onUnsigned(next);
            }}
          />
        </div>
      )}
    </div>
  );
}
