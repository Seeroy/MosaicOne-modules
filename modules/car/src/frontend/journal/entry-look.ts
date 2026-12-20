import type { TileTone } from "@mosaic/ui/components/icon-tile";
import type { Icon } from "@phosphor-icons/react";
import type { EntryView } from "../../shared/contract.ts";
import { CATEGORY_ICONS } from "../record/category-icons.ts";
import { TYPE_ICONS, TYPE_TONES } from "./type-icons.ts";

/** the sign and colour of a record: of its category when it is a spending */
export const entryLook = (
  entry: Pick<EntryView, "type" | "category">,
): { icon: Icon; tone: TileTone } => ({
  icon: entry.category ? CATEGORY_ICONS[entry.category] : TYPE_ICONS[entry.type],
  tone: entry.category === "insurance" ? 4 : TYPE_TONES[entry.type],
});
