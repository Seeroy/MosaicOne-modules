import { useLocale, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListRow } from "@mosaic/ui/components/list-row";
import { ArrowRight, UserCircle } from "@phosphor-icons/react";
import type { DriverView } from "../../shared/insurance-contract.ts";
import { dayText, number } from "../common/format.ts";
import { KbmStep } from "./KbmStep.tsx";

export function DriverRow({ driver, onOpen }: { driver: DriverView; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  const value = (kbm: number) => number(kbm, locale, 2);
  const about = [
    driver.experienceYears === null ? "" : t("insurance.experience", { n: driver.experienceYears }),
    driver.claims > 0 ? t("insurance.claims", { n: driver.claims }) : "",
    driver.assumed ? t("insurance.assumed") : "",
  ].filter(Boolean);
  return (
    <ListRow
      wrap
      lead={<IconTile icon={UserCircle} tone={1} />}
      title={driver.name}
      note={about.length > 0 ? about.join(", ") : undefined}
      chevron
      onClick={onOpen}
    >
      <span className="flex items-center gap-2">
        <KbmStep
          figure={driver.kbm.class}
          note={`${t("insurance.now")}, ${value(driver.kbm.value)}`}
          present
        />
        <ArrowRight className="text-meta size-4 shrink-0" aria-hidden="true" />
        <KbmStep
          figure={driver.next.class}
          note={`${t("insurance.since", { date: dayText(driver.next.startsOn, locale) })}, ${value(driver.next.value)}`}
        />
      </span>
    </ListRow>
  );
}
