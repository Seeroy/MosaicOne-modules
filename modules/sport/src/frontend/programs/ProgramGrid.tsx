import { useT } from "@mosaic/sdk/frontend";
import { Repeat } from "@phosphor-icons/react";
import type { ProgramView } from "../../shared/contract.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { ProgramCard } from "./ProgramCard.tsx";

export function ProgramGrid({
  programs,
  onOpen,
}: {
  programs: readonly ProgramView[];
  onOpen: (id: string) => void;
}) {
  const t = useT();
  if (programs.length === 0) {
    return <EmptyNote icon={Repeat} title={t("program.empty")} text={t("program.emptyText")} />;
  }
  return (
    <div className="grid items-start gap-3 md:grid-cols-2">
      {programs.map((program) => (
        <ProgramCard key={program.id} program={program} onOpen={() => onOpen(program.id)} />
      ))}
    </div>
  );
}
