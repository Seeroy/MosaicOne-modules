import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Barcode, MagnifyingGlass } from "@phosphor-icons/react";
import { useState } from "react";
import type { Chosen } from "../editor/found-item.ts";
import { BarcodeField } from "./BarcodeField.tsx";
import { FoodPicker } from "./FoodPicker.tsx";

type Way = "search" | "barcode";

/** the two ways of finding a food without a model */
export function AddFood({ onPick }: { onPick: (chosen: Chosen) => void }) {
  const t = useT();
  const [way, setWay] = useState<Way>("search");
  return (
    <div className="flex flex-col gap-3">
      <Segmented<Way>
        label={t("picker.way")}
        value={way}
        onChange={setWay}
        options={[
          { value: "search", label: t("picker.bySearch"), icon: MagnifyingGlass },
          { value: "barcode", label: t("picker.byBarcode"), icon: Barcode },
        ]}
      />
      {way === "search" ? <FoodPicker onPick={onPick} /> : <BarcodeField onPick={onPick} />}
    </div>
  );
}
