import type { useT } from "@mosaic/sdk/frontend";

export function duration(minutes: number, t: ReturnType<typeof useT>): string {
  const hours = Math.floor(minutes / 60);
  return hours === 0
    ? t("time.minutes", { n: minutes })
    : t("time.hours", { h: hours, n: minutes % 60 });
}
