import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { Device } from "../../shared/kinds.ts";
import { useDayRecord } from "../api/use-figures.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { DayDialog } from "./DayDialog.tsx";
import { emptyForm, formOf } from "./report-form.ts";

/** The window over a day of a device that is already written down */
export function DayWindow({
  open,
  date,
  device,
  today,
  onClose,
}: {
  open: boolean;
  date: string;
  device: Device;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const found = useDayRecord({ date, device });
  // the first answer fills the form, later ones must not take away what is being typed
  const [record, setRecord] = useState(found.data?.record);
  if (record === undefined && found.data) setRecord(found.data.record);
  if (record === undefined && found.isError) {
    return open && <LoadFailure error={found.error} onRetry={() => void found.refetch()} />;
  }
  if (record === undefined) {
    return (
      <p role="status" className="sr-only">
        {t("loading")}
      </p>
    );
  }
  return (
    <DayDialog
      open={open}
      saved={record !== null}
      initial={record ? formOf(record, locale) : emptyForm(date, device)}
      today={today}
      onClose={onClose}
    />
  );
}
