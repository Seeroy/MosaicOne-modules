import type { TileTone } from "@mosaic/ui/components/icon-tile";
import { Gauge, GasPump, type Icon, Receipt, Tire, Wrench } from "@phosphor-icons/react";
import type { EntryType } from "../../shared/kinds.ts";

export const TYPE_ICONS: Record<EntryType, Icon> = {
  fuel: GasPump,
  repair: Wrench,
  expense: Receipt,
  mileage: Gauge,
  tires: Tire,
};

/** the colour of a kind, the same as its share of the spending charts */
export const TYPE_TONES: Record<EntryType, TileTone> = {
  fuel: 1,
  repair: 2,
  tires: 3,
  expense: 5,
  mileage: "muted",
};
