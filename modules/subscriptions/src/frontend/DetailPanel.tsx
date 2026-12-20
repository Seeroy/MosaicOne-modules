import { useT, useToast } from "@mosaic/sdk/frontend";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { cn } from "@mosaic/ui/lib/utils";
import {
  Archive,
  ArrowCounterClockwise,
  Bell,
  CalendarCheck,
  CalendarDots,
  CreditCard,
  Link as LinkIcon,
  Note,
  PencilSimple,
  Receipt,
  Repeat,
  Trash,
  Wallet,
} from "@phosphor-icons/react";
import { useState } from "react";
import { CATEGORIES } from "../catalog.ts";
import type { Overview } from "../contract.ts";
import { monthlyCost, progressOf } from "../dates.ts";
import { useFormat } from "./format.ts";
import { Mark } from "./Mark.tsx";
import { categoryLabel, type Row, saveBody, sumBy } from "./model.ts";
import { Panel } from "./Panel.tsx";
import { usePeriodName } from "./SubscriptionRow.tsx";
import { useRemove, useSave } from "./use-overview.ts";

const TONE = { overdue: "bg-danger", soon: "bg-warn", later: "bg-(--tone)", archived: "bg-meta" };
const HISTORY = 5;

/** one subscription in full: what it costs, when it is charged, what was paid and what can be done */
export function DetailPanel({
  row,
  data,
  onClose,
  onEdit,
  onPay,
}: {
  row: Row;
  data: Overview;
  onClose: () => void;
  onEdit: () => void;
  onPay: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const format = useFormat();
  const period = usePeriodName();
  const save = useSave("/subscription");
  const removeSubscription = useRemove("/subscription/delete");
  const removePayment = useRemove("/payment/delete");
  const [all, setAll] = useState(false);
  const [asking, setAsking] = useState(false);
  const [dropping, setDropping] = useState<string>();
  const archived = row.status === "archived";
  const payments = data.payments.filter((payment) => payment.subscription_id === row.id);
  const shown = all ? payments : payments.slice(0, HISTORY);
  const paid = sumBy(payments, (payment) => payment.amount)[0];
  const daily = row.balance !== null;
  const share = archived ? 0 : progressOf(row, data.today);
  const kind = daily ? "runsOut" : row.trial_until ? "trialEnds" : "charge";
  const facts = [
    row.status !== "archived" && {
      icon: CalendarCheck,
      label: t(`detail.${kind}`),
      value: `${format.date(row.due, data.today)} · ${format.when(row.due, data.today)}`,
    },
    {
      icon: Repeat,
      label: t("detail.period"),
      value: period(row.interval_months),
    },
    row.interval_months !== 0 && {
      icon: CalendarDots,
      label: t("detail.perMonth"),
      value: `${format.money(Math.round(monthlyCost(row)), row.currency)} · ${t("detail.perYear", {
        sum: format.money(Math.round(monthlyCost(row) * 12), row.currency),
      })}`,
    },
    daily &&
      row.balance !== null && {
        icon: Wallet,
        label: t("detail.balance"),
        value: format.money(row.balance, row.currency),
      },
    row.method && { icon: CreditCard, label: t("detail.method"), value: row.method },
    row.reminder_days.length > 0 &&
      !archived && {
        icon: Bell,
        label: t("detail.reminders"),
        value: row.reminder_days
          .toSorted((a, b) => a - b)
          .map((days) => (days === 0 ? t("remind.dayOf") : t("remind.before", { n: days })))
          .join(", "),
      },
  ].filter((fact) => typeof fact === "object");
  return (
    <Panel
      lead={<Mark look={row} size="lg" />}
      title={row.name}
      subtitle={[
        row.category && categoryLabel(t, row.category, CATEGORIES),
        period(row.interval_months),
      ]
        .filter(Boolean)
        .join(" · ")}
      onClose={onClose}
      footer={
        asking ? (
          <>
            <p className="text-danger mr-auto text-sm">{t("detail.deleteAsk")}</p>
            <Button variant="outline" onClick={() => setAsking(false)}>
              {t("cancel")}
            </Button>
            <Button
              variant="destructive"
              loading={removeSubscription.isPending}
              onClick={() =>
                removeSubscription.mutate(row.id, {
                  onSuccess: onClose,
                  onError: (error) => toast.fail(error),
                })
              }
            >
              <Trash />
              {t("detail.delete")}
            </Button>
          </>
        ) : (
          <>
            {!archived && (
              <Button variant="primary" onClick={onPay}>
                <Receipt weight="bold" />
                {t(daily ? "row.topUp" : "row.pay")}
              </Button>
            )}
            <Button variant="secondary" onClick={onEdit}>
              <PencilSimple />
              {t("edit")}
            </Button>
            <Button
              variant="ghost"
              loading={save.isPending}
              onClick={() =>
                save.mutate(saveBody(row, { archived: !archived }), {
                  onSuccess: () => {
                    if (!archived) onClose();
                  },
                  onError: (error) => toast.fail(error),
                })
              }
            >
              {archived ? <ArrowCounterClockwise /> : <Archive />}
              {t(archived ? "detail.restore" : "detail.archive")}
            </Button>
            <Tooltip content={t("detail.delete")}>
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto"
                aria-label={t("detail.delete")}
                onClick={() => setAsking(true)}
              >
                <Trash />
              </Button>
            </Tooltip>
          </>
        )
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-3xl font-semibold tracking-tight tabular-nums">
          {format.money(row.amount, row.currency)}
          {daily && (
            <span className="text-muted-foreground text-base font-normal">
              {" "}
              {t("detail.perDay")}
            </span>
          )}
        </p>
        {!archived && (
          <div className="flex flex-col gap-1.5">
            <span aria-hidden="true" className="bg-track block h-1.5 overflow-hidden rounded-full">
              <span
                style={{ width: `${share * 100}%` }}
                className={cn("block h-full rounded-full", TONE[row.status])}
              />
            </span>
            <p
              className={cn(
                "text-[13px]",
                row.status === "overdue" ? "text-danger" : "text-muted-foreground",
              )}
            >
              {t(`detail.${kind}`)}: {format.when(row.due, data.today)}
            </p>
          </div>
        )}
      </div>
      <ListCard>
        {facts.map(({ icon: FactIcon, label, value }) => (
          <ListRow
            key={label}
            lead={<FactIcon weight="duotone" className="text-accent-text size-5 shrink-0" />}
            title={value}
            note={label}
            wrap
          />
        ))}
        {row.url && (
          <a
            href={row.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:bg-track flex min-h-13 items-center gap-3 px-4 py-3"
          >
            <LinkIcon weight="duotone" className="text-accent-text size-5 shrink-0" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-[15px] font-medium">
                {row.url.replace(/^https?:\/\//, "")}
              </span>
              <span className="text-muted-foreground text-[13px]">{t("detail.link")}</span>
            </span>
          </a>
        )}
        {row.note && (
          <ListRow
            lead={<Note weight="duotone" className="text-accent-text size-5 shrink-0" />}
            title={<span className="font-normal whitespace-pre-wrap">{row.note}</span>}
            note={t("detail.note")}
            wrap
          />
        )}
      </ListCard>
      <section className="flex flex-col gap-2">
        <h3 className="flex items-baseline justify-between gap-2 text-[15px] font-semibold">
          {t("detail.history")}
          {paid && (
            <span className="text-muted-foreground text-[13px] font-normal">
              {t("detail.paidTotal", {
                n: payments.length,
                sum: format.money(paid[1], paid[0]),
              })}
            </span>
          )}
        </h3>
        {payments.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("detail.noPayments")}</p>
        ) : (
          <ListCard>
            {shown.map((payment) => (
              <div key={payment.id} className="flex items-center">
                <div className="min-w-0 flex-1">
                  <ListRow
                    title={format.date(payment.paid_on, data.today)}
                    note={format.when(payment.paid_on, data.today)}
                    end={format.money(payment.amount, payment.currency)}
                  />
                </div>
                {dropping === payment.id ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    className="mr-3"
                    loading={removePayment.isPending}
                    onClick={() =>
                      removePayment.mutate(payment.id, {
                        onSuccess: () => setDropping(undefined),
                        onError: (error) => toast.fail(error),
                      })
                    }
                  >
                    {t("detail.sure")}
                  </Button>
                ) : (
                  <Tooltip content={t("detail.removePayment")}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="mr-3"
                      aria-label={t("detail.removePayment")}
                      onClick={() => setDropping(payment.id)}
                    >
                      <Trash />
                    </Button>
                  </Tooltip>
                )}
              </div>
            ))}
          </ListCard>
        )}
        {payments.length > HISTORY && (
          <Button variant="ghost" size="sm" className="self-start" onClick={() => setAll(!all)}>
            {t(all ? "detail.fewer" : "detail.more", { n: payments.length - HISTORY })}
          </Button>
        )}
      </section>
    </Panel>
  );
}
