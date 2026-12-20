import { useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { SubjectCard } from "../../shared/contract.ts";
import { STATUS_FILL } from "./status-look.ts";

/** every lab of a subject as a segment, in order: the whole course at one look */
export function LabStrip({ labs }: { labs: SubjectCard["labs"] }) {
  const t = useT();
  const said = labs.map((lab) => `${lab.title}: ${t(`status.${lab.status}`)}`);
  return (
    <span role="img" aria-label={said.join(", ")} className="flex h-2 w-full gap-0.5">
      {labs.map((lab, index) => (
        <span
          key={lab.id}
          title={said[index]}
          className={cn("min-w-0 flex-1 rounded-full", STATUS_FILL[lab.status])}
        />
      ))}
    </span>
  );
}
