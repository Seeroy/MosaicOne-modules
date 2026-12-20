import { Barbell, CalendarX, type Icon, Snowflake, Hourglass, Ticket } from "@phosphor-icons/react";
import type { MembershipStatus } from "../../../shared/gym/states.ts";

export const STATUS_LOOK: Record<MembershipStatus, { icon: Icon; badge: string }> = {
  active: {
    icon: Barbell,
    badge: "text-success bg-[color-mix(in_oklab,var(--success)_15%,transparent)]",
  },
  frozen: {
    icon: Snowflake,
    badge: "text-mnt bg-[color-mix(in_oklab,var(--mnt)_15%,transparent)]",
  },
  upcoming: {
    icon: Hourglass,
    badge: "text-mnt bg-[color-mix(in_oklab,var(--mnt)_15%,transparent)]",
  },
  spent: {
    icon: Ticket,
    badge: "text-danger bg-[color-mix(in_oklab,var(--danger)_15%,transparent)]",
  },
  expired: { icon: CalendarX, badge: "text-muted-foreground bg-surface-warm" },
};
