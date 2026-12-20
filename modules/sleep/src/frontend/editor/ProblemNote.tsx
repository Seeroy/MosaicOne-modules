import { useT } from "@mosaic/sdk/frontend";
import { WarningCircle } from "@phosphor-icons/react";
import type { Problem } from "./night-form.ts";

export function ProblemNote({ problem }: { problem: Problem }) {
  const t = useT();
  return (
    <p role="alert" className="text-danger flex items-center gap-2 text-[13px]">
      <WarningCircle weight="duotone" className="size-4 shrink-0" aria-hidden="true" />
      {t(`problem.${problem}`)}
    </p>
  );
}
