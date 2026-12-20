import { useT } from "@mosaic/sdk/frontend";
import { WarningCircle } from "@phosphor-icons/react";

export function ProblemNote({ problem }: { problem: string }) {
  const t = useT();
  return (
    <p role="status" className="text-warn flex items-center gap-1.5 text-[13px]">
      <WarningCircle weight="duotone" className="size-4 shrink-0" aria-hidden="true" />
      {t(`problem.${problem}`)}
    </p>
  );
}
