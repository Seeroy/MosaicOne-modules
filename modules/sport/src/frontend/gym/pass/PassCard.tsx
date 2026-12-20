import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ModuleTile } from "@mosaic/ui/components/module-tile";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { cn } from "@mosaic/ui/lib/utils";
import { PencilSimple, Ticket } from "@phosphor-icons/react";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { dayText } from "../../../shared/days.ts";
import { daysText } from "../../../shared/gym/format.ts";
import { headlineOf } from "./headline.ts";
import { PassMeter } from "./PassMeter.tsx";
import { PassStub } from "./PassStub.tsx";
import { StatusBadge } from "./StatusBadge.tsx";

const LONG = { day: "numeric", month: "long" } as const;

export function PassCard({
  membership,
  noticeDays,
  lowVisits,
  onEdit,
  onFreeze,
}: {
  membership: MembershipView;
  noticeDays: number;
  lowVisits: number;
  onEdit: () => void;
  onFreeze: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { club, end, daysLeft, left, startsOn, status } = membership;
  const headline = headlineOf(membership, locale);
  const low = left !== null && left <= lowVisits;
  const ending = daysLeft !== null && daysLeft <= noticeDays && status === "active";
  const urgent = left === null ? ending : low;
  return (
    <Card className="rounded-[28px]">
      <div className="flex flex-col gap-4 p-5">
        <header className="flex items-center gap-3">
          <ModuleTile color="reminders" className="size-9">
            <Ticket weight="duotone" className="size-5" />
          </ModuleTile>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <h2 className="max-w-full truncate text-base font-semibold">{club}</h2>
            <StatusBadge membership={membership} />
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("gym.pass.edit", { club })}
            onClick={onEdit}
          >
            <PencilSimple weight="duotone" />
          </Button>
        </header>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          <p className="flex items-baseline gap-2">
            <span
              className={cn(
                "font-mono text-[42px] leading-none font-medium tracking-tight tabular-nums",
                urgent && "text-warn",
                status === "frozen" && "text-muted-foreground",
              )}
            >
              {headline.value}
            </span>
            <span className="text-muted-foreground text-sm">
              {t(`gym.pass.${headline.caption}`, { unit: headline.unit })}
            </span>
          </p>
          <p className={cn("text-muted-foreground ml-auto text-[13px]", ending && "text-warn")}>
            {status === "upcoming" && t("gym.pass.from", { date: dayText(startsOn, locale, LONG) })}{" "}
            {end === null
              ? t("gym.pass.noEnd")
              : t("gym.pass.until", { date: dayText(end, locale, LONG) })}
            {end !== null &&
              left !== null &&
              daysLeft !== null &&
              ` · ${daysText(daysLeft, locale)}`}
          </p>
        </div>
        <PassMeter membership={membership} />
      </div>
      <PassStub membership={membership} onFreeze={onFreeze} />
    </Card>
  );
}
