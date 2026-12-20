import { useT } from "@mosaic/sdk/frontend";
import { ListCard } from "@mosaic/ui/components/list-card";
import { Button } from "@mosaic/ui/components/ui/button";
import { HandCoins, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { DriverView, InsuranceData } from "../../shared/insurance-contract.ts";
import { Section } from "../common/Section.tsx";
import { DriverDialog } from "./DriverDialog.tsx";
import { DriverRow } from "./DriverRow.tsx";
import { PayoutDialog } from "./PayoutDialog.tsx";
import { PayoutRow } from "./PayoutRow.tsx";

type Opened = { kind: "driver"; driver?: DriverView } | { kind: "payout" } | null;

export function DriversCard({
  car,
  data,
  currency,
}: {
  car: string;
  data: InsuranceData;
  currency: string;
}) {
  const t = useT();
  const [opened, setOpened] = useState<Opened>(null);
  const close = (): void => setOpened(null);
  return (
    <Section bare title={t("insurance.drivers")}>
      {data.drivers.length > 0 && (
        <ListCard>
          {data.drivers.map((driver) => (
            <DriverRow
              key={driver.id}
              driver={driver}
              onOpen={() => setOpened({ kind: "driver", driver })}
            />
          ))}
        </ListCard>
      )}
      <p className="text-meta px-1 text-xs">{t("insurance.kbmSource")}</p>
      {data.payouts.length > 0 && (
        <ul className="flex flex-col gap-1">
          {data.payouts.map((payout) => (
            <PayoutRow key={payout.id} payout={payout} currency={currency} />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setOpened({ kind: "driver" })}>
          <Plus weight="bold" aria-hidden="true" />
          {t("insurance.addDriver")}
        </Button>
        {data.drivers.length > 0 && (
          <Button variant="ghost" onClick={() => setOpened({ kind: "payout" })}>
            <HandCoins weight="duotone" aria-hidden="true" />
            {t("insurance.addPayout")}
          </Button>
        )}
      </div>
      {opened?.kind === "driver" && <DriverDialog driver={opened.driver} onClose={close} />}
      {opened?.kind === "payout" && (
        <PayoutDialog car={car} drivers={data.drivers.map((one) => one.name)} onClose={close} />
      )}
    </Section>
  );
}
