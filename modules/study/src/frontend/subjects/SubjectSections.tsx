import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Chalkboard, Flask, Folder, Note, Notebook, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { SubjectDetail } from "../../shared/contract.ts";
import { TaskList } from "../agenda/TaskList.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import { FileSection } from "../files/FileSection.tsx";
import { HomeworkDialog } from "../items/HomeworkDialog.tsx";
import { AddNoteButton } from "../links/AddNoteButton.tsx";
import { NoteList } from "../links/NoteList.tsx";
import { LessonList } from "../schedule/LessonList.tsx";
import { AddLabsForm } from "./AddLabsForm.tsx";
import { LabRow } from "./LabRow.tsx";

/** labs and homework on the wide side, lessons and materials beside them */
export function SubjectSections({
  detail,
  onOpen,
}: {
  detail: SubjectDetail;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  const { subject, labs, homework, lessons, files, notes, today } = detail;
  const submitted = labs.filter((lab) => lab.status === "submitted").length;

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[3fr_2fr]">
      <div className="flex min-w-0 flex-col gap-3">
        <SectionCard
          icon={Flask}
          title={t("lab.many")}
          meta={labs.length > 0 && t("subject.submitted", { done: submitted, total: labs.length })}
        >
          {labs.length > 0 && (
            <ul className="flex flex-col gap-2">
              {labs.map((lab) => (
                <LabRow key={lab.id} lab={lab} onOpen={onOpen} />
              ))}
            </ul>
          )}
          <AddLabsForm subjectId={subject.id} />
        </SectionCard>
        <SectionCard
          icon={Notebook}
          title={t("homework.many")}
          actions={
            <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
              <Plus weight="bold" aria-hidden="true" />
              {t("homework.add")}
            </Button>
          }
        >
          {homework.length > 0 ? (
            <TaskList tasks={homework} today={today} onOpen={onOpen} />
          ) : (
            <p className="text-muted-foreground text-[13px]">{t("homework.empty")}</p>
          )}
        </SectionCard>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <SectionCard icon={Chalkboard} title={t("lesson.coming")}>
          {lessons.length > 0 ? (
            <LessonList lessons={lessons} named={false} noted={notes !== null} />
          ) : (
            <p className="text-muted-foreground text-[13px]">{t("lesson.none")}</p>
          )}
        </SectionCard>
        <SectionCard icon={Folder} title={t("files.materials")}>
          <FileSection target={subject.id} role="material" files={files} />
        </SectionCard>
        {notes && (
          <SectionCard
            icon={Note}
            title={t("notes.title")}
            actions={<AddNoteButton target={subject.id} />}
          >
            <NoteList notes={notes} />
          </SectionCard>
        )}
        <Card className="p-4 empty:hidden">
          <RelatedRecords entity="subject" id={subject.id} />
        </Card>
      </div>
      {adding && (
        <HomeworkDialog
          open
          homework={undefined}
          subjects={[{ id: subject.id, name: subject.name }, ...detail.others]}
          today={today}
          subject={subject.name}
          onClose={() => setAdding(false)}
        />
      )}
    </div>
  );
}
