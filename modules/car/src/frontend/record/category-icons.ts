import {
  CarProfile,
  Coin,
  DotsThree,
  Drop,
  type Icon,
  LetterCircleP,
  Receipt,
  RoadHorizon,
  ShieldCheck,
} from "@phosphor-icons/react";
import type { ExpenseCategory } from "../../shared/kinds.ts";

export const CATEGORY_ICONS: Record<ExpenseCategory, Icon> = {
  wash: Drop,
  parking: LetterCircleP,
  fine: Receipt,
  insurance: ShieldCheck,
  tax: Coin,
  toll: RoadHorizon,
  accessories: CarProfile,
  other: DotsThree,
};
