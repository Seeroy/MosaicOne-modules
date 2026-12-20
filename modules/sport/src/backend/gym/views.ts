import {
  defineView,
  type Translate,
  type UiNode,
  type ViewDefinition,
  type ViewRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import { byEnd, type Held, isCurrent } from "../../domain/gym/state.ts";
import { weekStart } from "../../shared/days.ts";
import { daysText, visitsText } from "../../shared/gym/format.ts";
import { heldBy, todayOf } from "./actions/held.ts";
import type { Services } from "../services.ts";
import { gymWordsOf, longDay } from "./words.ts";

const MAX_MEMBERSHIPS = 3;

interface Shown {
  locale: string;
  /** nobody has used the gym yet */
  unused: boolean;
  visitedToday: boolean;
  week: number;
  memberships: Held[];
}

function membershipNodes({ membership, state }: Held, locale: string, t: Translate): UiNode[] {
  const { left, end, daysLeft, status } = state;
  const until =
    end === null
      ? t("gym.view.noEnd")
      : t("gym.view.until", { day: longDay(end, locale), left: daysText(daysLeft ?? 0, locale) });
  const row: UiNode = {
    type: "row",
    icon: status === "frozen" ? "timer" : "calendar",
    title: membership.club,
    meta: left === null ? t("gym.view.unlimited") : visitsText(left, locale),
    note: status === "active" ? until : `${gymWordsOf(locale).statuses[status]}, ${until}`,
    to: `/m/sport/gym/memberships/${membership.id}`,
  };
  const list: UiNode = { type: "list", items: [row] };
  if (membership.visitsTotal === null || left === null) return [list];
  const meter: UiNode = {
    type: "meter",
    value: left,
    max: membership.visitsTotal,
    label: t("gym.view.left"),
  };
  return [list, meter];
}

/** without a membership or a visit there is nothing to show but where to add one */
const offer = (t: Translate): UiNode => ({
  type: "card",
  title: t("gym.view.title"),
  children: [{ type: "empty", title: t("gym.view.noMembership"), icon: "calendar" }],
  footer: { type: "link", label: t("gym.view.add"), to: "/m/sport/gym" },
});

function render({ locale, unused, visitedToday, week, memberships }: Shown, t: Translate): UiNode {
  if (unused) return offer(t);
  const checkIn: UiNode = {
    type: "button",
    label: gymWordsOf(locale).checkIn,
    variant: "primary",
    action: { tool: "sport.check_in", input: {} },
  };
  return {
    type: "card",
    title: t("gym.view.title"),
    sub: visitedToday ? t("gym.view.visitedToday", { n: week }) : t("gym.view.week", { n: week }),
    ...(!visitedToday && { actions: [checkIn] }),
    children:
      memberships.length === 0
        ? [{ type: "empty", title: t("gym.view.noMembership"), icon: "calendar" }]
        : memberships.flatMap((held) => membershipNodes(held, locale, t)),
    footer: { type: "link", label: t("gym.view.open"), to: "/m/sport/gym" },
  };
}

export function gymViews(services: Services): ViewDefinition[] {
  return [
    defineView({
      id: "sport.gym",
      title: { ru: "Зал", en: "Gym" },
      params: z.object({}),
      widget: { kind: "card" },
      load: async ({ ctx }: { ctx: ViewRunContext }): Promise<Shown> => {
        const today = todayOf(services, ctx);
        const [all, week, latest] = await Promise.all([
          heldBy(services, ctx),
          services.visits.list(ctx.userId, { from: weekStart(today), to: today }),
          services.visits.list(ctx.userId, { limit: 1 }),
        ]);
        return {
          locale: ctx.locale,
          unused: all.length === 0 && latest.length === 0,
          visitedToday: week.some((visit) => visit.date === today),
          week: week.length,
          memberships: all.filter(isCurrent).toSorted(byEnd).slice(0, MAX_MEMBERSHIPS),
        };
      },
      render,
    }),
  ];
}
