import { useLocale, useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { dayText } from "../../../shared/days.ts";
import { STATUS_LOOK } from "./status-look.ts";

export function StatusBadge({ membership }: { membership: MembershipView }) {
  const t = useT();
  const locale = useLocale();
  const { status, freeze } = membership;
  const look = STATUS_LOOK[status];
  const IconComponent = look.icon;
  const until = status === "frozen" ? freeze?.until : null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        look.badge,
      )}
    >
      <IconComponent weight="duotone" className="size-3.5" aria-hidden="true" />
      {until
        ? t("gym.pass.frozenUntil", { date: dayText(until, locale) })
        : t(`gym.status.${status}`)}
    </span>
  );
}
