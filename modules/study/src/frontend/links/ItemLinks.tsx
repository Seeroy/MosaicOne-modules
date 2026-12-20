import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import type { Item } from "../../shared/contract.ts";
import { AddNoteButton } from "./AddNoteButton.tsx";
import { NoteList } from "./NoteList.tsx";
import { TaskSection } from "./TaskSection.tsx";

export type ItemLinksView = Pick<Item, "taskLink" | "notes">;

/** What a saved lab or homework is tied to: its task, its notes and the records linked by hand */
export function ItemLinks({
  kind,
  id,
  done,
  dirty,
  links,
}: {
  kind: "lab" | "homework";
  id: string;
  done: boolean;
  dirty: boolean;
  links: ItemLinksView;
}) {
  const t = useT();
  return (
    <>
      <TaskSection itemId={id} link={links.taskLink} done={done} dirty={dirty} />
      {links.notes && (
        <section
          aria-label={t("notes.title")}
          className="border-border flex flex-col gap-2 border-t pt-3"
        >
          <div className="flex items-center gap-2">
            <h3 className="text-muted-foreground mr-auto text-xs font-medium">
              {t("notes.title")}
            </h3>
            <AddNoteButton target={id} dirty={dirty} />
          </div>
          <NoteList notes={links.notes} dirty={dirty} />
        </section>
      )}
      <RelatedRecords entity={kind} id={id} />
    </>
  );
}
