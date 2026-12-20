import { useLocale, useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import { Paperclip } from "@phosphor-icons/react";
import type { LabView } from "../../shared/contract.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { shortDay } from "../common/dates.ts";
import { LabStatusMenu } from "./LabStatusMenu.tsx";
import { STATUS_FILL } from "./status-look.ts";

export function LabRow({ lab, onOpen }: { lab: LabView; onOpen: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useStudyAction();
  return (
    <li className="flex items-center gap-3">
      <span
        className={cn("h-9 w-1 shrink-0 rounded-full", STATUS_FILL[lab.status])}
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => onOpen(lab.id)}
        className="focus-visible:ring-ring rounded-small hover:bg-surface-warm flex min-w-0 flex-1 flex-col items-start gap-0.5 px-1.5 py-1 text-left transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
      >
        <span className="w-full truncate text-sm font-medium">{lab.title}</span>
        <span className="text-muted-foreground flex items-center gap-2 text-xs">
          <span className={cn("font-mono", lab.debt && "text-danger")}>
            {lab.submittedOn
              ? t("lab.submittedOn", { date: shortDay(lab.submittedOn, locale) })
              : lab.dueOn
                ? t("due.until", { date: shortDay(lab.dueOn, locale) })
                : t("due.none")}
          </span>
          {lab.files.length > 0 && (
            <span className="flex items-center gap-0.5 font-mono">
              <Paperclip aria-hidden="true" />
              {lab.files.length}
              <span className="sr-only">{t("files.title")}</span>
            </span>
          )}
        </span>
      </button>
      <LabStatusMenu
        status={lab.status}
        name={lab.title}
        disabled={busy}
        onChange={(status) => void act("study.set_lab", { id: lab.id, status })}
      />
    </li>
  );
}
