import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ListChecks } from "@phosphor-icons/react";
import type { OperationView } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { OperationRow } from "../operations/OperationRow.tsx";

export function RecentOperations({
  operations,
  today,
  onOpen,
  onAll,
}: {
  operations: readonly OperationView[];
  today: string;
  onOpen: (id: string) => void;
  onAll: () => void;
}) {
  const t = useT();
  return (
    <SectionCard
      icon={ListChecks}
      title={t("recent.title")}
      actions={
        <Button variant="ghost" size="sm" onClick={onAll}>
          {t("all")}
        </Button>
      }
    >
      {operations.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("recent.empty")}</p>
      ) : (
        <ul className="flex flex-col">
          {operations.map((operation) => (
            <li key={operation.id}>
              <OperationRow operation={operation} today={today} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
