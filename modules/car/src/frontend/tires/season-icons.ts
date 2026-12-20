import { CloudSun, type Icon, Snowflake, Sun } from "@phosphor-icons/react";
import type { Season } from "../../shared/kinds.ts";

export const SEASON_ICONS: Record<Season, Icon> = {
  summer: Sun,
  winter: Snowflake,
  all_season: CloudSun,
};
