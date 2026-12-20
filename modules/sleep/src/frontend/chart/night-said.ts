import type { Translate } from "@mosaic/sdk";
import type { NightView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { dayLong } from "../common/dates.ts";

export function nightSaid(
  date: string,
  night: NightView | undefined,
  locale: string,
  t: Translate,
): string {
  const told = night
    ? [
        formatMinutes(night.asleep, locale),
        night.bedTime && night.wakeTime
          ? `${night.bedTime} - ${night.wakeTime}`
          : t("strip.noHours"),
        `${t("score.title")} ${night.quality.score}`,
      ].join(", ")
    : t("strip.noNight");
  return `${dayLong(date, locale)}: ${told}`;
}
