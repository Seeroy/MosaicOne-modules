import { useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListRow } from "@mosaic/ui/components/list-row";
import { FilePdf } from "@phosphor-icons/react";
import { useReport } from "../api/use-report.ts";

/** the PDF report of a car as a row of its actions */
export function ReportRow({ car }: { car: string }) {
  const t = useT();
  const report = useReport(car, "pdf");
  return (
    <ListRow
      wrap
      lead={<IconTile icon={FilePdf} tone="danger" />}
      title={t("car.report")}
      note={report.busy ? t("loading") : t("car.reportNote")}
      chevron
      onClick={() => !report.busy && report.save()}
    />
  );
}
