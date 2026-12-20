import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { useNight } from "../api/use-sleep.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { NightDialog } from "./NightDialog.tsx";
import { formOf } from "./night-form.ts";
import { MissingNight } from "./MissingNight.tsx";

/** The window over a night that is already written down */
export function NightWindow({
  open,
  id,
  today,
  onClose,
}: {
  open: boolean;
  id: string;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const found = useNight(id);
  // the first answer fills the form, later ones must not take away what is being typed
  const [night, setNight] = useState(found.data?.night);
  if (night === undefined && found.data) setNight(found.data.night);
  if (night === undefined && found.isError) {
    return open && <LoadFailure error={found.error} onRetry={() => void found.refetch()} />;
  }
  if (night === undefined) {
    return (
      <p role="status" className="sr-only">
        {t("loading")}
      </p>
    );
  }
  if (night === null) return <MissingNight onClose={onClose} />;
  return (
    <NightDialog
      open={open}
      id={night.id}
      initial={formOf(night, locale)}
      today={today}
      onClose={onClose}
    />
  );
}
