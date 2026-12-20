import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Trash } from "@phosphor-icons/react";
import type { PayoutView } from "../../shared/insurance-contract.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { dayText, money } from "../common/format.ts";

export function PayoutRow({ payout, currency }: { payout: PayoutView; currency: string }) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useCarAction();
  const about = [
    dayText(payout.date, locale),
    payout.driver ?? "",
    payout.amount === null ? "" : money(payout.amount, currency, locale),
    payout.atFault ? t("insurance.atFault") : t("insurance.notAtFault"),
  ].filter(Boolean);
  return (
    <li className="flex items-center gap-2 text-sm">
      <span className="min-w-0 flex-1">{about.join(", ")}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("insurance.removePayout", { date: dayText(payout.date, locale) })}
        disabled={busy}
        onClick={() => void act("car.remove_payout", { id: payout.id })}
      >
        <Trash />
      </Button>
    </li>
  );
}
