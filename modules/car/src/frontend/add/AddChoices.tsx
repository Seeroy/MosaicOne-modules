import { useAction, useNavigate, useT } from "@mosaic/sdk/frontend";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { Gauge, GasPump, Tire, Wrench } from "@phosphor-icons/react";
import type { CarView } from "../../shared/contract.ts";
import { EXPENSE_CATEGORIES } from "../../shared/kinds.ts";
import { CATEGORY_ICONS } from "../record/category-icons.ts";
import { CHAT_STARTS, type Choice } from "./choice.ts";
import { ChatStart } from "./ChatStart.tsx";
import { KindTile } from "./KindTile.tsx";

export function AddChoices({
  car,
  onPick,
  onClose,
}: {
  car: CarView;
  onPick: (choice: Choice) => void;
  onClose: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  const { run } = useAction();
  return (
    <FormSheet title={t("add.title")} tall={false} onClose={onClose}>
      <div className="grid shrink-0 grid-cols-3 gap-2">
        {CHAT_STARTS.map(({ icon, label, ask }) => (
          <ChatStart
            key={label}
            icon={icon}
            label={t(label)}
            onClick={() => {
              onClose();
              void run({ ask: t(ask, { car: car.name }) });
            }}
          />
        ))}
      </div>
      <p className="text-muted-foreground shrink-0 px-1 text-[13px]">{t("add.chatHint")}</p>
      <div className="grid shrink-0 grid-cols-4 gap-x-2 gap-y-4 pt-2">
        <KindTile
          icon={GasPump}
          tone={1}
          label={t("types.fuel")}
          onClick={() => onPick({ type: "fuel" })}
        />
        <KindTile
          icon={Wrench}
          tone={2}
          label={t("types.repair")}
          onClick={() => onPick({ type: "repair" })}
        />
        <KindTile
          icon={Gauge}
          tone="muted"
          label={t("types.mileage")}
          onClick={() => onPick({ type: "mileage" })}
        />
        <KindTile
          icon={Tire}
          tone={3}
          label={t("add.tires")}
          onClick={() => {
            onClose();
            navigate("/m/car/tires");
          }}
        />
        {EXPENSE_CATEGORIES.map((category) => (
          <KindTile
            key={category}
            icon={CATEGORY_ICONS[category]}
            tone={category === "insurance" ? 4 : 5}
            label={t(`add.categories.${category}`)}
            onClick={() => onPick({ type: "expense", category })}
          />
        ))}
      </div>
    </FormSheet>
  );
}
