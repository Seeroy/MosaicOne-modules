import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { Car, CheckCircle, Garage } from "@phosphor-icons/react";
import type { CarView } from "../../shared/contract.ts";
import { number } from "../common/format.ts";

/** the cars of the owner to switch between, and the way to the garage */
export function CarSheet({
  cars,
  current,
  onChoose,
  onClose,
}: {
  cars: readonly CarView[];
  current: string;
  onChoose: (id: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  return (
    <FormSheet title={t("garage.mine")} tall={false} onClose={onClose}>
      <ListCard>
        {cars.map((car) => (
          <ListRow
            key={car.id}
            lead={<IconTile icon={Car} tone={car.id === current ? "accent" : "muted"} />}
            title={car.archived ? `${car.name} (${t("car.archived")})` : car.name}
            note={
              car.odometer === null ? undefined : t("units.km", { n: number(car.odometer, locale) })
            }
            end={
              car.id === current && (
                <>
                  <CheckCircle
                    weight="fill"
                    className="text-accent-text size-6"
                    aria-hidden="true"
                  />
                  <span className="sr-only">{t("car.current")}</span>
                </>
              )
            }
            onClick={() => {
              onChoose(car.id);
              onClose();
            }}
          />
        ))}
        <ListRow
          lead={<IconTile icon={Garage} tone="muted" />}
          title={t("garage.title")}
          chevron
          onClick={() => {
            onClose();
            navigate("/m/car/cars");
          }}
        />
      </ListCard>
    </FormSheet>
  );
}
