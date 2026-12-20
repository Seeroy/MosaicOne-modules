import { useModuleApi, useToast } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { ExportSchema, type Period } from "./work-api.ts";

function save(filename: string, csv: string): void {
  // the mark at the start makes spreadsheets read the file as UTF-8
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** The report of the shown period as a file */
export function useCsv(period: Period, date: string | undefined) {
  const api = useModuleApi();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const download = async (): Promise<void> => {
    setSaving(true);
    try {
      const file = await api.get("/export", ExportSchema, { period, ...(date && { date }) });
      save(file.filename, file.csv);
    } catch (error: unknown) {
      toast.fail(error);
    } finally {
      setSaving(false);
    }
  };
  return { download, saving };
}
