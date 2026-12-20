import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { Card } from "@mosaic/ui/components/ui/card";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { dayText } from "../../../shared/days.ts";
import { visitsText } from "../../../shared/gym/format.ts";
import { StatusBadge } from "./StatusBadge.tsx";

const WITH_YEAR = { day: "numeric", month: "short", year: "numeric" } as const;

export function PastPasses({
  memberships,
  onOpen,
}: {
  memberships: readonly MembershipView[];
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  if (memberships.length === 0) return null;
  return (
    <Card className="px-4 py-1">
      <Disclosure title={t("gym.pass.past", { n: memberships.length })}>
        <ul className="flex flex-col">
          {memberships.map((membership) => (
            <li key={membership.id}>
              <button
                type="button"
                onClick={() => onOpen(membership.id)}
                className="hover:bg-surface-warm focus-visible:ring-ring rounded-control flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-2 py-2 text-left text-sm outline-none focus-visible:ring-2"
              >
                <span className="min-w-0 flex-1 truncate font-medium">{membership.club}</span>
                <span className="text-meta font-mono text-xs">
                  {[
                    dayText(membership.startsOn, locale, WITH_YEAR),
                    membership.end && dayText(membership.end, locale, WITH_YEAR),
                  ]
                    .filter(Boolean)
                    .join(" - ")}
                </span>
                <span className="text-muted-foreground text-xs">
                  {visitsText(membership.used, locale)}
                </span>
                <StatusBadge membership={membership} />
              </button>
            </li>
          ))}
        </ul>
      </Disclosure>
    </Card>
  );
}
