import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowSquareOut, ListPlus, Timer } from "@phosphor-icons/react";
import type { TaskLinkView } from "../../shared/contract.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { duration } from "../common/duration.ts";

/** The task of a lab or homework and the time spent in focus on it; nothing while tasks takes no part */
export function TaskSection({
  itemId,
  link,
  done,
  dirty,
}: {
  itemId: string;
  link: TaskLinkView;
  done: boolean;
  /** leaving would lose what was typed, so the way out waits for a save */
  dirty: boolean;
}) {
  const t = useT();
  const navigate = useNavigate();
  const { act, busy } = useStudyAction();
  if (link.state === "off" || link.state === "unavailable") return null;
  const path = link.state === "linked" ? link.path : null;

  return (
    <section
      aria-label={t("taskLink.title")}
      className="border-border flex flex-col gap-2 border-t pt-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-muted-foreground mr-auto text-xs font-medium">{t("taskLink.title")}</h3>
        {path && (
          <Button variant="outline" size="sm" disabled={dirty} onClick={() => navigate(path)}>
            <ArrowSquareOut weight="duotone" aria-hidden="true" />
            {t("taskLink.open")}
          </Button>
        )}
        {link.state === "none" && !done && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy || dirty}
            onClick={() => void act("study.send_to_tasks", { id: itemId })}
          >
            <ListPlus weight="duotone" aria-hidden="true" />
            {t("taskLink.send")}
          </Button>
        )}
      </div>
      {link.state === "linked" ? (
        <>
          <p className="flex items-center gap-2 text-[13px]">
            <Timer weight="duotone" className="text-accent-text size-4" aria-hidden="true" />
            {link.focusMinutes > 0
              ? t("taskLink.focus", { time: duration(link.focusMinutes, t) })
              : t("taskLink.noFocus")}
          </p>
          <p className="text-meta text-xs">{t("taskLink.linked")}</p>
        </>
      ) : (
        <p className="text-meta text-xs">
          {done
            ? t("taskLink.noneDone")
            : link.removed
              ? t("taskLink.removed")
              : t("taskLink.none")}
        </p>
      )}
    </section>
  );
}
