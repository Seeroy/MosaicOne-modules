import { ModuleApiError, useModuleApi, useT, useToast } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { SwitchLine } from "@mosaic/ui/components/switch-line";
import {
  Archive,
  Bell,
  CalendarDots,
  CalendarPlus,
  CreditCard,
  Hourglass,
  ImageSquare,
  Lightning,
  Palette,
  Repeat,
  Wallet,
} from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { CATEGORIES, guessService, MAX_REMINDERS, REMINDER_CHOICES } from "../catalog.ts";
import { Currencies, Favicon, SaveInput, type Subscription } from "../contract.ts";
import { addDays } from "../dates.ts";
import { Appearance, type Look } from "./Appearance.tsx";
import { Mark } from "./Mark.tsx";
import { categoryLabel } from "./model.ts";
import { MultiChips } from "./MultiChips.tsx";
import { readMoney, writeMoney } from "./money.ts";
import { useFormat } from "./format.ts";
import { useSave } from "./use-overview.ts";

const PRESETS: readonly string[] = ["-1", "0", "1", "3", "6", "12"];
const PERIOD_KEY: Record<string, string> = {
  "-1": "daily",
  "0": "once",
  "1": "monthly",
  "3": "quarterly",
  "6": "semiannual",
  "12": "yearly",
};

export function SubscriptionForm({
  item,
  all,
  today,
  onClose,
}: {
  item: Subscription | undefined;
  all: readonly Subscription[];
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const format = useFormat();
  const save = useSave("/subscription");
  const api = useModuleApi();
  const toast = useToast();
  const favicon = useMutation({
    mutationFn: (url: string) => api.send("POST", "/favicon", Favicon, { body: { url } }),
    onSuccess: ({ logo }) => {
      touched.current.look = true;
      setDraft((current) => ({ ...current, look: { ...current.look, logo } }));
    },
    onError: (error) => {
      if (error instanceof ModuleApiError && error.status === 404) toast.show(t("form.noSiteLogo"));
      else toast.fail(error);
    },
  });
  const touched = useRef({ look: Boolean(item?.icon || item?.logo), category: Boolean(item) });
  const [initial] = useState(() => {
    const interval = String(item?.interval_months ?? 1);
    const look: Look = {
      icon: item?.icon ?? null,
      tone: item?.tone ?? null,
      logo: item?.logo ?? null,
    };
    return {
      name: item?.name ?? "",
      category: item?.category ?? "",
      amount: item ? writeMoney(item.amount, item.currency) : "",
      currency: item?.currency ?? "RUB",
      period: PRESETS.find((one) => one === interval) ?? "custom",
      months: PRESETS.some((one) => one === interval) ? "" : interval,
      next: item?.next_on ?? today,
      trial: item?.trial_until ?? "",
      balance: item?.balance == null ? "" : writeMoney(item.balance, item.currency),
      look: look,
      note: item?.note ?? "",
      url: item?.url ?? "",
      method: item?.method ?? "",
      reminders: item?.reminder_days ?? [1],
      finance: item?.finance ?? true,
      archived: item?.archived ?? false,
    };
  });
  const [draft, setDraft] = useState(initial);
  const [looks, setLooks] = useState(false);
  const patch = (next: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...next }));
  const months = draft.period === "custom" ? Number(draft.months) : Number(draft.period);
  const daily = months === -1;
  const input = SaveInput.safeParse({
    id: item?.id,
    revision: item?.revision,
    name: draft.name,
    category: draft.category,
    amount: readMoney(draft.amount, draft.currency),
    currency: draft.currency,
    interval_months: months,
    next_on: draft.next,
    trial_until: daily ? null : draft.trial || null,
    balance: daily ? readMoney(draft.balance, draft.currency) : null,
    archived: draft.archived,
    icon: draft.look.icon,
    tone: draft.look.tone,
    logo: draft.look.logo,
    note: draft.note,
    url: draft.url,
    method: draft.method,
    reminder_days: draft.reminders.toSorted((a, b) => a - b),
    finance: draft.finance,
  });
  const used = [...new Set(all.map((row) => row.category).filter(Boolean))].filter(
    (name) => !CATEGORIES.some((known) => known === name),
  );
  const categories = [...CATEGORIES, ...used].map((name) => ({
    value: name,
    label: categoryLabel(t, name, CATEGORIES),
  }));
  const price = readMoney(draft.amount, draft.currency);
  const balance = readMoney(draft.balance, draft.currency);
  const runsOut =
    daily && price && balance !== undefined && draft.next
      ? addDays(draft.next, Math.floor(balance / price))
      : undefined;
  const nameError =
    draft.name.trim() === ""
      ? undefined
      : all.some(
            (row) =>
              row.id !== item?.id &&
              row.name.toLocaleLowerCase() === draft.name.trim().toLocaleLowerCase(),
          )
        ? t("form.nameTaken")
        : undefined;
  return (
    <EditorDialog
      open
      mark={
        <EditorMark>
          <CreditCard weight="duotone" />
        </EditorMark>
      }
      name={item?.name ?? ""}
      label={t(item ? "form.edit" : "form.new")}
      onClose={onClose}
      dirty={JSON.stringify(draft) !== JSON.stringify(initial)}
      canSave={input.success}
      saving={save.isPending}
      onSave={() => {
        if (input.success) save.mutate(input.data, { onSuccess: onClose });
      }}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={t("look.title")}
          aria-expanded={looks}
          onClick={() => setLooks(!looks)}
          className="focus-visible:ring-ring cursor-pointer rounded-[17px] outline-none focus-visible:ring-2"
        >
          <Mark look={{ ...draft.look, name: draft.name || "?" }} size="lg" />
        </button>
        <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor="subscription-name">
            {t("form.name")}
          </label>
          <input
            id="subscription-name"
            value={draft.name}
            maxLength={100}
            autoFocus={!item}
            placeholder={t("form.namePlaceholder")}
            onChange={(event) => {
              const name = event.target.value;
              const guess = guessService(name);
              patch({
                name,
                ...(guess &&
                  !touched.current.look && { look: { ...draft.look, icon: guess.icon } }),
                ...(guess && !touched.current.category && { category: guess.category }),
              });
            }}
            className="placeholder:text-meta w-full bg-transparent text-2xl font-semibold tracking-tight outline-none sm:text-[28px]"
          />
          {nameError && <p className="text-warn text-xs">{nameError}</p>}
        </div>
        <button
          type="button"
          onClick={() => setLooks(!looks)}
          className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-1.5 text-[13px]"
        >
          <Palette weight="duotone" className="size-4" />
          <span className="max-sm:hidden">{t("look.title")}</span>
        </button>
      </div>
      {looks && (
        <FieldGroup>
          <Appearance
            value={draft.look}
            onChange={(look) => {
              touched.current.look = true;
              patch({ look });
            }}
          />
        </FieldGroup>
      )}

      <FieldGroup className="grid grid-cols-[1fr_auto] items-stretch divide-y-0">
        <BigField
          label={t(daily ? "form.priceDay" : "form.price")}
          value={draft.amount}
          inputMode="decimal"
          onChange={(amount) => patch({ amount })}
          placeholder="0"
          error={draft.amount !== "" && price === undefined ? t("form.badAmount") : undefined}
        />
        <div className="border-border flex w-32 items-center border-l px-3">
          <SelectField
            aria-label={t("form.currency")}
            value={draft.currency}
            onValueChange={(currency) =>
              patch({ currency: Currencies.find((code) => code === currency) ?? initial.currency })
            }
            options={Currencies.map((code) => ({ value: code, label: code }))}
            className="border-transparent bg-transparent"
          />
        </div>
      </FieldGroup>

      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-xs font-medium">{t("form.period")}</p>
        <ChipRail
          wrap
          label={t("form.period")}
          value={draft.period}
          onChange={(period) =>
            period && patch({ period, trial: period === "-1" ? "" : draft.trial })
          }
          options={[
            ...PRESETS.map((value) => ({
              value,
              label: t(`period.${PERIOD_KEY[value]}`),
              icon: value === "-1" ? Lightning : value === "0" ? CalendarPlus : Repeat,
            })),
            { value: "custom", label: t("period.custom"), icon: CalendarDots },
          ]}
        />
      </div>

      <FieldGroup>
        {draft.period === "custom" && (
          <BigField
            label={t("form.months")}
            value={draft.months}
            inputMode="numeric"
            unit={t("form.monthsUnit")}
            onChange={(next) => patch({ months: next.replace(/\D/g, "") })}
            error={
              draft.months !== "" && !(months >= 1 && months <= 120)
                ? t("form.badMonths")
                : undefined
            }
          />
        )}
        <div className="grid sm:grid-cols-2 sm:divide-x sm:divide-(--border)">
          <BigField
            label={t(daily ? "form.balanceOn" : months === 0 ? "form.payDay" : "form.nextCharge")}
            type="date"
            value={draft.next}
            onChange={(next) => patch({ next })}
          />
          {daily ? (
            <BigField
              label={t("form.balance")}
              value={draft.balance}
              inputMode="decimal"
              unit={draft.currency}
              onChange={(next) => patch({ balance: next })}
              hint={runsOut ? t("form.runsOut", { date: format.date(runsOut, today) }) : undefined}
            />
          ) : (
            <BigField
              label={t("form.trial")}
              type="date"
              value={draft.trial}
              onChange={(trial) => patch({ trial })}
              hint={draft.trial ? undefined : t("form.trialHint")}
            />
          )}
        </div>
      </FieldGroup>

      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-xs font-medium">{t("form.category")}</p>
        <ChipRail
          wrap
          clearable
          label={t("form.category")}
          value={categories.some((one) => one.value === draft.category) ? draft.category : null}
          onChange={(category) => {
            touched.current.category = true;
            patch({ category: category ?? "" });
          }}
          options={categories}
        />
        <FieldGroup>
          <BigField
            label={t("form.ownCategory")}
            value={categories.some((one) => one.value === draft.category) ? "" : draft.category}
            maxLength={60}
            onChange={(category) => {
              touched.current.category = true;
              patch({ category });
            }}
          />
        </FieldGroup>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
          <Bell weight="duotone" className="size-4" />
          {t("form.remind")}
        </p>
        <MultiChips
          label={t("form.remind")}
          max={MAX_REMINDERS}
          value={draft.reminders}
          onChange={(reminders) => patch({ reminders })}
          options={[...new Set([...REMINDER_CHOICES, ...draft.reminders])]
            .toSorted((a, b) => a - b)
            .map((days) => ({
              value: days,
              label: days === 0 ? t("remind.dayOf") : t("remind.before", { n: days }),
            }))}
        />
        <p className="text-meta text-xs">{t("form.remindHint")}</p>
      </div>

      <FieldGroup>
        <BigField
          label={t("form.method")}
          value={draft.method}
          maxLength={60}
          placeholder={t("form.methodPlaceholder")}
          onChange={(method) => patch({ method })}
        />
        <BigField
          label={t("form.url")}
          value={draft.url}
          maxLength={300}
          placeholder="https://"
          onChange={(url) => patch({ url })}
          error={
            draft.url !== "" && !/^https?:\/\/\S+$/i.test(draft.url) ? t("form.badUrl") : undefined
          }
        />
        <BigField
          label={t("form.note")}
          value={draft.note}
          multiline
          maxLength={500}
          onChange={(note) => patch({ note })}
        />
      </FieldGroup>

      {/^https?:\/\/\S+$/i.test(draft.url) && (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          loading={favicon.isPending}
          onClick={() => favicon.mutate(draft.url)}
        >
          <ImageSquare />
          {t("form.siteLogo")}
        </Button>
      )}

      <FieldGroup>
        <SwitchLine
          icon={Wallet}
          title={t("form.finance")}
          note={t("form.financeNote")}
          checked={draft.finance}
          onChange={(finance) => patch({ finance })}
        />
        {item && (
          <SwitchLine
            icon={Archive}
            title={t("form.archived")}
            note={t("form.archivedNote")}
            checked={draft.archived}
            onChange={(archived) => patch({ archived })}
          />
        )}
      </FieldGroup>
      {runsOut === undefined && daily && (
        <p className="text-meta flex items-center gap-1.5 text-xs">
          <Hourglass className="size-4" />
          {t("form.dailyHint")}
        </p>
      )}
      {save.isError && (
        <p role="alert" className="text-danger text-sm">
          {t(
            save.error instanceof ModuleApiError && save.error.status === 409
              ? "changed"
              : "saveError",
          )}
        </p>
      )}
    </EditorDialog>
  );
}
