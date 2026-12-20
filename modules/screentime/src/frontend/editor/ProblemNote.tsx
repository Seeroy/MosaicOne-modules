import { useT } from "@mosaic/sdk/frontend";
import { Warning } from "@phosphor-icons/react";
import type { Problem } from "./report-form.ts";

export function ProblemNote({ problem }: { problem: Problem }) {
  const t = useT();
  return (
    <p role="status" className="text-warn flex items-start gap-2 text-[13px]">
      <Warning weight="duotone" className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {t(`problem.${problem}`)}
    </p>
  );
}
