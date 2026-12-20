import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { FileCsv, FilePdf } from "@phosphor-icons/react";
import type { ReportKind } from "../../shared/kinds.ts";
import { useReport } from "../api/use-report.ts";

/** saves the PDF report or the table of a car as a file of the device */
export function ReportButton({
  car,
  kind,
  compact = false,
  className,
}: {
  car: string;
  kind: ReportKind;
  /** only the sign, for the corner of a screen */
  compact?: boolean;
  className?: string;
}) {
  const t = useT();
  const report = useReport(car, kind);
  const IconComponent = kind === "pdf" ? FilePdf : FileCsv;
  return (
    <Button
      variant="outline"
      {...(compact && { size: "icon", "aria-label": t(`report.${kind}`) })}
      {...(className !== undefined && { className })}
      loading={report.busy}
      onClick={report.save}
    >
      <IconComponent weight="duotone" aria-hidden="true" />
      {!compact && t(`report.${kind}`)}
    </Button>
  );
}
