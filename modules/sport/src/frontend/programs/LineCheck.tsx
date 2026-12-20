import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Check, Warning } from "@phosphor-icons/react";
import { exerciseLine } from "../../shared/format.ts";
import type { ReadLine } from "./program-draft.ts";

/** how each line was understood, so a misread one is seen before saving */
export function LineCheck({ lines }: { lines: readonly ReadLine[] }) {
  const t = useT();
  const locale = useLocale();
  if (lines.length === 0) return null;
  return (
    <ul className="flex flex-col gap-0.5" aria-live="polite">
      {lines.map(({ line, exercise }, index) => (
        <li
          // oxlint-disable-next-line react/no-array-index-key
          key={`${index}/${line}`}
          className={`flex items-start gap-1.5 text-xs ${exercise ? "text-muted-foreground" : "text-danger"}`}
        >
          {exercise ? (
            <Check weight="bold" className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          ) : (
            <Warning weight="duotone" className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="min-w-0 font-mono break-words">
            {exercise ? exerciseLine(exercise, locale) : t("program.unreadLine", { line })}
          </span>
        </li>
      ))}
    </ul>
  );
}
