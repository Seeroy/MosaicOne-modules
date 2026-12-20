import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { MagnifyingGlass, Plus, Receipt } from "@phosphor-icons/react";
import type { OperationList as Listed } from "../../shared/contract.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { byDay } from "./by-day.ts";
import { DayGroup } from "./DayGroup.tsx";

export function OperationList({
  list,
  today,
  narrowed,
  loadingMore,
  onOpen,
  onMore,
  onAdd,
}: {
  list: Listed;
  today: string;
  narrowed: boolean;
  loadingMore: boolean;
  onOpen: (id: string) => void;
  onMore: () => void;
  onAdd: () => void;
}) {
  const t = useT();
  if (list.operations.length === 0) {
    return narrowed ? (
      <EmptyNote
        icon={MagnifyingGlass}
        title={t("operations.nothingFound")}
        text={t("operations.nothingFoundText")}
      />
    ) : (
      <EmptyNote
        icon={Receipt}
        title={t("operations.empty")}
        text={t("operations.emptyText")}
        action={
          <Button variant="primary" onClick={onAdd}>
            <Plus weight="bold" aria-hidden="true" />
            {t("operation.add")}
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {byDay(list.operations).map((day) => (
        <DayGroup key={day.date} day={day} today={today} onOpen={onOpen} />
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-meta font-mono text-xs">
          {t("operations.shown", { shown: list.operations.length, total: list.total })}
        </p>
        {list.operations.length < list.total && (
          <Button variant="outline" loading={loadingMore} onClick={onMore}>
            {t("more")}
          </Button>
        )}
      </div>
    </div>
  );
}
