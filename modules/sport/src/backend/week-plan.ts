import { defineEntity, defineView, describeWhen, todayIn, type UiNode } from "@mosaic/sdk";
import { z } from "zod";
import { Day, PlannedSessionSchema } from "../shared/input.ts";
import { MAX_PLANNED } from "../shared/limits.ts";
import { writePlan } from "./actions/week.ts";
import type { SportDb } from "./db.ts";
import type { Services } from "./services.ts";
import { createStores } from "./stores/index.ts";
import { dayMonth, wordsOf } from "./words.ts";

const NAME = "weekPlan";
const CARD = "sport.plan-card";

const WeekPlanSchema = z.object({
  from: Day,
  sessions: z.array(PlannedSessionSchema).min(1).max(MAX_PLANNED),
});

/** one proposal waits at a time, a newer one takes the place of the old */
export async function offerWeek(
  services: Services,
  userId: string,
  plan: z.output<typeof WeekPlanSchema>,
): Promise<string> {
  const key = "draft:weekPlan";
  const old = await services.ctx.kv.get(userId, key);
  if (typeof old === "string") await services.ctx.drafts.discard(userId, old);
  const draft = await services.ctx.drafts.create({
    userId,
    entity: NAME,
    payload: z.record(z.string(), z.json()).parse(plan),
  });
  await services.ctx.kv.set(userId, key, draft.id);
  return draft.id;
}

export const weekPlanEntity = (services: Services) =>
  defineEntity<typeof WeekPlanSchema, SportDb>({
    name: NAME,
    title: { ru: "План тренировок на неделю", en: "Training week plan" },
    schema: WeekPlanSchema,
    card: CARD,
    events: { created: "sport.changed" },
    commit: async (ctx, payload, tx) => {
      const today = todayIn(ctx.timeZone, services.now());
      await writePlan(createStores(tx), ctx, payload.sessions, today);
      return { id: payload.from };
    },
  });

export const weekPlanCard = () =>
  defineView({
    id: CARD,
    title: { ru: "План тренировок", en: "Training plan" },
    params: WeekPlanSchema,
    load: async ({ params, ctx }) => ({ plan: params, ctx }),
    render: ({ plan, ctx }, t): UiNode => ({
      type: "card",
      title: t("view.plan"),
      sub: t("view.planFrom", { date: dayMonth(plan.from) }),
      children: [
        {
          type: "list",
          items: plan.sessions.map((session) => ({
            type: "row",
            icon: "calendar",
            title: session.title,
            note: wordsOf(ctx.locale).kinds[session.kind],
            meta: describeWhen(
              session.time ? `${session.date}T${session.time}` : session.date,
              ctx.timeZone,
              ctx.locale,
            ),
          })),
        },
      ],
    }),
  });
