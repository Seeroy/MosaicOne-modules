import { useToast } from "@mosaic/sdk/frontend";
import type { ReportKind } from "../../shared/kinds.ts";
import { ReportFile } from "../../shared/screens-contract.ts";
import { saveFile } from "../common/save-file.ts";
import { useAsk } from "./use-save.ts";

/** the PDF report or the table of a car, saved as a file of the device */
export function useReport(car: string, kind: ReportKind) {
  const toast = useToast();
  const report = useAsk("/report", ReportFile);
  return {
    busy: report.isPending,
    save: () =>
      report.mutate(
        { car, kind },
        {
          onSuccess: (file) => saveFile(file.name, file.mime, file.data),
          onError: (error) => toast.fail(error),
        },
      ),
  };
}
