import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { X } from "@phosphor-icons/react";
import type { LessonView } from "../../shared/contract.ts";
import { MANUAL_SOURCE } from "../../shared/states.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { longDay } from "../common/dates.ts";
import { ClassNoteButton } from "../links/ClassNoteButton.tsx";

export function LessonRow({
  lesson,
  named = true,
  noted = false,
}: {
  lesson: LessonView;
  named?: boolean;
  noted?: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useStudyAction();
  const when = longDay(lesson.date, locale);
  const remove = t("lesson.remove", { when });
  const id = lesson.source === MANUAL_SOURCE ? lesson.id : null;
  return (
    <li className="border-border flex min-h-10 items-center gap-3 border-t py-1.5 first:border-t-0">
      <span className="w-36 shrink-0 font-mono text-xs">
        {when}
        {lesson.start && <span className="text-meta block">{lesson.start}</span>}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">
        {named ? lesson.subject : lesson.kind ? t(`kind.${lesson.kind}`) : t("kind.any")}
      </span>
      {named && lesson.kind && (
        <span className="text-muted-foreground text-xs">{t(`kind.${lesson.kind}`)}</span>
      )}
      {noted && <ClassNoteButton subjectId={lesson.subjectId} date={lesson.date} when={when} />}
      {id && (
        <Tooltip content={remove}>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={remove}
            disabled={busy}
            onClick={() => void act("study.remove_lesson", { id })}
          >
            <X />
          </Button>
        </Tooltip>
      )}
    </li>
  );
}
