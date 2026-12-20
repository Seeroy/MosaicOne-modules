import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { useState } from "react";
import type { CarView } from "../../shared/contract.ts";
import { dayText, money, number } from "../common/format.ts";
import { Section } from "../common/Section.tsx";
import { SectionLink } from "../common/SectionLink.tsx";
import { CarDialog } from "./CarDialog.tsx";

export function CarSpecs({ car }: { car: CarView }) {
  const t = useT();
  const locale = useLocale();
  const [editing, setEditing] = useState(false);
  const unit = (value: number | null, key: string, digits = 0): string =>
    value === null ? "" : t(key, { n: number(value, locale, digits) });
  const rows: ReadonlyArray<readonly [string, string]> = [
    [t("fields.bodyType"), car.bodyType ? t(`bodyTypes.${car.bodyType}`) : ""],
    [t("fields.color"), car.color ?? ""],
    [t("fields.engineVolume").replace(/,.*$/, ""), unit(car.engineVolume, "units.liters", 1)],
    [t("fields.powerHp").replace(/,.*$/, ""), unit(car.powerHp, "units.hp")],
    [t("fields.fuelType"), t(`fuelTypes.${car.fuelType}`)],
    [t("fields.tankLiters").replace(/,.*$/, ""), unit(car.tankLiters, "units.liters")],
    [t("car.startOdometer"), unit(car.initialOdometer || null, "units.km")],
    [t("fields.year"), car.year === null ? "" : String(car.year)],
    [t("fields.soldOn"), car.soldOn ? dayText(car.soldOn, locale) : ""],
    [
      t("fields.soldPrice"),
      car.soldPrice === null ? "" : money(car.soldPrice, car.currency, locale),
    ],
  ];
  return (
    <Section
      bare
      title={t("car.characteristics")}
      action={<SectionLink label={t("record.edit")} onClick={() => setEditing(true)} />}
    >
      <Card className="overflow-hidden p-0">
        <dl className="bg-border grid grid-cols-2 gap-px">
          {rows
            .filter(([, value]) => value !== "")
            .map(([label, value]) => (
              // an odd last cell takes the whole row, the rules between cells are the gaps
              <div
                key={label}
                className="bg-surface-solid flex min-w-0 flex-col px-4 py-3 last:odd:col-span-2"
              >
                <dt className="text-muted-foreground text-xs">{label}</dt>
                <dd className="text-[15px] font-medium break-words">{value}</dd>
              </div>
            ))}
        </dl>
      </Card>
      {editing && <CarDialog car={car} onClose={() => setEditing(false)} />}
    </Section>
  );
}
