import { useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { Archive, ArrowCounterClockwise, Trash } from "@phosphor-icons/react";
import type { CarView } from "../../shared/contract.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { ReportRow } from "./ReportRow.tsx";

export function CarActions({
  car,
  onSell,
  onGone,
}: {
  car: CarView;
  onSell: () => void;
  onGone: () => void;
}) {
  const t = useT();
  const { act, busy } = useCarAction();
  const remove = async (): Promise<void> => {
    if (await act("car.remove_car", { car: car.id })) onGone();
  };
  return (
    <ListCard>
      <ReportRow car={car.id} />
      {car.archived ? (
        <ListRow
          lead={<IconTile icon={ArrowCounterClockwise} tone="muted" />}
          title={t("car.restore")}
          chevron
          onClick={() => !busy && void act("car.restore", { car: car.id })}
        />
      ) : (
        <ListRow
          wrap
          lead={<IconTile icon={Archive} tone="muted" />}
          title={t("car.sell")}
          note={t("car.sellNote")}
          chevron
          onClick={onSell}
        />
      )}
      <ListRow
        danger
        lead={<IconTile icon={Trash} tone="danger" />}
        title={t("car.remove")}
        onClick={() => !busy && void remove()}
      />
    </ListCard>
  );
}
