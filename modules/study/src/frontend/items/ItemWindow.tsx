import { useLastOpened } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { useItem } from "../api/use-study.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { HomeworkDialog } from "./HomeworkDialog.tsx";
import { LabDialog } from "./LabDialog.tsx";

/** The window over a homework or a lab of an address or of a pressed row */
export function ItemWindow({ id, onClose }: { id: string | undefined; onClose: () => void }) {
  const shown = useLastOpened(id ?? null);
  const item = useItem(shown?.value);
  const [read, setRead] = useState<number>();
  if (shown && item.isSuccess && read !== shown.opening) setRead(shown.opening);
  if (!shown) return null;
  if (!item.data) {
    // the read fails right after a delete too, and the window that showed the item leaves by itself
    const lost = item.isError && read !== shown.opening && id !== undefined;
    return lost ? <LoadFailure error={item.error} onRetry={() => void item.refetch()} /> : null;
  }
  const { task, subjects, today, taskLink, notes } = item.data;
  const links = { taskLink, notes };
  const common = { open: id !== undefined, onClose };
  return task.type === "homework" ? (
    <HomeworkDialog
      key={shown.opening}
      {...common}
      homework={task}
      subjects={subjects}
      today={today}
      links={links}
    />
  ) : (
    <LabDialog key={shown.opening} {...common} lab={task} links={links} />
  );
}
