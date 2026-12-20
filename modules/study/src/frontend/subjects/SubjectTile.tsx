import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { cn } from "@mosaic/ui/lib/utils";
import { Chalkboard, Notebook, Warning } from "@phosphor-icons/react";
import type { SubjectCard } from "../../shared/contract.ts";
import { shortDay, weekday } from "../common/dates.ts";
import { LabStrip } from "./LabStrip.tsx";

export function SubjectTile({
  subject,
  onOpen,
}: {
  subject: SubjectCard;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const next = subject.nextLesson;
  return (
    <li className="flex">
      <Card
        className={cn(
          "hover:border-border-strong w-full transition-colors motion-reduce:transition-none",
          subject.archived && "opacity-70",
        )}
      >
        <button
          type="button"
          onClick={() => onOpen(subject.id)}
          className="focus-visible:ring-ring rounded-card flex h-full flex-col items-stretch gap-3 p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
        >
          <span className="flex flex-col gap-0.5">
            <span className="line-clamp-2 text-[15px] font-semibold">{subject.name}</span>
            <span className="text-muted-foreground truncate text-xs">
              {subject.teacher || t("subject.noTeacher")}
            </span>
          </span>
          <span className="mt-auto flex flex-col gap-2">
            {subject.labs.length > 0 && (
              <>
                <span className="font-mono text-xs">
                  {t("subject.submitted", { done: subject.submitted, total: subject.labs.length })}
                </span>
                <LabStrip labs={subject.labs} />
              </>
            )}
            <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              {subject.debts > 0 && (
                <span className="text-danger flex items-center gap-1">
                  <Warning weight="duotone" aria-hidden="true" />
                  {t("subject.debts", { n: subject.debts })}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Notebook weight="duotone" aria-hidden="true" />
                {t("subject.homework", { n: subject.openHomework })}
              </span>
              {next && (
                <span className="flex items-center gap-1 font-mono">
                  <Chalkboard weight="duotone" aria-hidden="true" />
                  {weekday(next.date, locale)}, {shortDay(next.date, locale)}
                </span>
              )}
            </span>
          </span>
        </button>
      </Card>
    </li>
  );
}
