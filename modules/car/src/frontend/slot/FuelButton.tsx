import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { GasPump } from "@phosphor-icons/react";
import { useState } from "react";
import { FuelWindow } from "./FuelWindow.tsx";

/** the button under the chat composer, nothing is read until it is pressed */
export function FuelButton() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <GasPump weight="duotone" aria-hidden="true" />
        {t("view.fuel")}
      </Button>
      {open && <FuelWindow onClose={() => setOpen(false)} />}
    </>
  );
}
