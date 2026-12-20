import { ModuleApiError, useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { SwitchLine } from "@mosaic/ui/components/switch-line";
import { CalendarCheck, Receipt, Repeat } from "@phosphor-icons/react";
import { useState } from "react";
import { PaymentInput } from "../contract.ts";
import { addDays, advance, remainingBalance } from "../dates.ts";
import { useFormat } from "./format.ts";
import { Mark } from "./Mark.tsx";
import type { Row } from "./model.ts";
import { readMoney, writeMoney } from "./money.ts";
import { useSave } from "./use-overview.ts";

const STEPS = ["1", "2", "3", "6", "12"];

/** a payment: for several periods at once, with a new price if it changed, and what comes of it */
export function RenewDialog({
  item,
  today,
  onClose,
}: {
  item: Row;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const format = useFormat();
  const save = useSave("/payment");
  const [id] = useState(() => crypto.randomUUID());
  const daily = item.balance !== null;
  const once = item.interval_months === 0;
  const canRenew = item.status !== "archived";
  const [periods, setPeriods] = useState("1");
  const [price, setPrice] = useState("");
  const [typed, setTyped] = useState<string>();
  const [date, setDate] = useState(today);
  const [renew, setRenew] = useState(canRenew);
  const count = daily || once ? 1 : Number(periods);
  const newPrice = price === "" ? undefined : readMoney(price, item.currency);
  const unit = newPrice ?? item.amount;
  const amountText = typed ?? writeMoney(daily ? item.amount : unit * (count || 1), item.currency);
  const amount = readMoney(amountText, item.currency);
  const valid = date <= today && (!daily || !renew || date >= item.next_on);
  const input = PaymentInput.safeParse({
    id,
    subscription_id: item.id,
    amount,
    revision: item.revision,
    paid_on: date,
    renew,
    periods: count,
    new_amount: newPrice !== undefined && newPrice !== item.amount ? newPrice : null,
  });
  let forecast: string | undefined;
  if (renew && amount) {
    if (daily && item.balance !== null) {
      const rest = remainingBalance(item.amount, item.balance, item.next_on, date) + amount;
      forecast = t("renew.runsOut", {
        date: format.date(addDays(date, Math.floor(rest / unit)), today),
      });
    } else if (!daily && count >= 1 && count <= 60) {
      forecast = t(once ? "renew.archive" : "renew.next", {
        date: format.date(advance(item, count), today),
      });
    }
  }
  return (
    <EditorDialog
      open
      mark={
        <EditorMark>
          <Receipt weight="duotone" />
        </EditorMark>
      }
      name={item.name}
      label={t(daily ? "renew.topUpTitle" : "renew.title")}
      onClose={onClose}
      dirty={typed !== undefined || price !== "" || periods !== "1" || date !== today}
      canSave={input.success && valid}
      saving={save.isPending}
      onSave={() => {
        if (input.success && valid) save.mutate(input.data, { onSuccess: onClose });
      }}
    >
      <div className="flex items-center gap-3">
        <Mark look={item} size="md" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{item.name}</p>
          <p className="text-muted-foreground text-[13px]">
            {t("renew.price", { sum: format.money(item.amount, item.currency) })}
          </p>
        </div>
      </div>
      {!daily && !once && (
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs font-medium">{t("renew.periods")}</p>
          <ChipRail
            wrap
            label={t("renew.periods")}
            value={periods}
            onChange={(next) => {
              if (!next) return;
              setPeriods(next);
              setTyped(undefined);
            }}
            options={STEPS.map((value) => ({ value, label: `×${value}`, icon: Repeat }))}
          />
        </div>
      )}
      <FieldGroup>
        <BigField
          label={t(daily ? "renew.topUpAmount" : "renew.amount")}
          value={amountText}
          inputMode="decimal"
          unit={item.currency}
          onChange={setTyped}
          error={amount === undefined ? t("form.badAmount") : undefined}
        />
        <BigField
          label={t("renew.paidOn")}
          type="date"
          value={date}
          max={today}
          onChange={setDate}
          error={!valid ? t(date > today ? "renew.future" : "renew.beforeBalance") : undefined}
        />
        {canRenew && (
          <BigField
            label={t("renew.newPrice")}
            value={price}
            inputMode="decimal"
            unit={item.currency}
            placeholder={writeMoney(item.amount, item.currency)}
            onChange={(next) => {
              setPrice(next);
              setTyped(undefined);
            }}
            hint={t("renew.newPriceHint")}
            error={price !== "" && newPrice === undefined ? t("form.badAmount") : undefined}
          />
        )}
      </FieldGroup>
      {canRenew && (
        <FieldGroup>
          <SwitchLine
            icon={CalendarCheck}
            title={t(daily ? "renew.moveBalance" : "renew.move")}
            note={t(daily ? "renew.moveBalanceNote" : "renew.moveNote")}
            checked={renew}
            onChange={setRenew}
          />
        </FieldGroup>
      )}
      {forecast && (
        <p className="bg-accent-soft text-accent-text rounded-control flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium">
          <CalendarCheck weight="duotone" className="size-5 shrink-0" />
          {forecast}
        </p>
      )}
      {save.isError && (
        <p role="alert" className="text-danger text-sm">
          {t(
            save.error instanceof ModuleApiError && save.error.status === 422
              ? "badBalance"
              : save.error instanceof ModuleApiError && save.error.status === 409
                ? "changed"
                : "saveError",
          )}
        </p>
      )}
    </EditorDialog>
  );
}
