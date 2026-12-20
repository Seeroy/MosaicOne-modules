import { defineEntity, defineView, type ModuleDraftInfo, todayIn, type UiNode } from "@mosaic/sdk";
import { z } from "zod";
import { asleepOf, recordOf } from "../domain/night.ts";
import { formatMinutes } from "../shared/duration.ts";
import { type NightFields, NightFieldsSchema } from "../shared/input.ts";
import { writeNight } from "./actions/nights.ts";
import type { SleepDb } from "./db.ts";
import { NIGHT_SAVED, type Services } from "./services.ts";
import { createStores } from "./stores/index.ts";
import { nightName, wordsOf } from "./words.ts";

const NAME = "night";
const CARD = "sleep.night-card";

/** one draft waits per night, a newer reading takes the place of the old */
export async function offerNight(
  services: Services,
  userId: string,
  night: NightFields,
): Promise<ModuleDraftInfo> {
  const key = `draft:${night.date}`;
  const old = await services.ctx.kv.get(userId, key);
  if (typeof old === "string") await services.ctx.drafts.discard(userId, old);
  const draft = await services.ctx.drafts.create({
    userId,
    entity: NAME,
    payload: z.record(z.string(), z.json()).parse(JSON.parse(JSON.stringify(night))),
  });
  await services.ctx.kv.set(userId, key, draft.id);
  return draft;
}

export const nightEntity = (services: Services) =>
  defineEntity<typeof NightFieldsSchema, SleepDb>({
    name: NAME,
    title: { ru: "Ночь сна", en: "A night of sleep" },
    schema: NightFieldsSchema,
    card: CARD,
    events: { created: NIGHT_SAVED, updated: NIGHT_SAVED },
    evaluate: async (ctx, fields) =>
      (await services.nights.byDate(ctx.userId, fields.date))
        ? { note: wordsOf(ctx.locale).merged }
        : {},
    commit: async (ctx, fields, tx) => {
      const { before, night } = await writeNight(
        services,
        createStores(tx),
        ctx,
        fields,
        "screenshot",
      );
      return { id: night.id, updated: before !== null };
    },
  });

const plain = (value: number | null): string | null => (value === null ? null : String(value));

/** the figures of a night as pairs, only those that are told */
export function figureRows(fields: NightFields, locale: string) {
  const words = wordsOf(locale);
  const record = recordOf(fields);
  const time = (minutes: number | null) =>
    minutes === null ? null : formatMinutes(minutes, locale);
  const rows: Array<[string, string | null]> = [
    [words.bed, record.bedTime],
    [words.wake, record.wakeTime],
    [words.asleep, time(asleepOf(record))],
    [words.awake, time(record.awakeMinutes)],
    [words.awakenings, plain(record.awakenings)],
    [words.deep, time(record.deepMinutes)],
    [words.rem, time(record.remMinutes)],
    [words.light, time(record.lightMinutes)],
    [words.heart, plain(record.heartRateAvg)],
    [words.heartMin, plain(record.heartRateMin)],
    [words.feeling, record.feeling === null ? null : `${record.feeling}/5`],
    [words.note, record.note || null],
  ];
  return rows.flatMap(([label, value]) => (value === null ? [] : [{ label, value }]));
}

export const nightCard = (services: Services) =>
  defineView({
    id: CARD,
    title: { ru: "Ночь сна", en: "A night of sleep" },
    params: NightFieldsSchema,
    load: async ({ params, ctx }) => ({ fields: params, ctx }),
    render: ({ fields, ctx }, t): UiNode => ({
      type: "card",
      title: t("view.night"),
      sub: nightName(fields.date, ctx.timeZone, ctx.locale),
      children: [{ type: "kv", items: figureRows(fields, ctx.locale) }],
      ...(fields.date > todayIn(ctx.timeZone, services.now()) && {
        footer: { type: "badge", text: t("view.future"), tone: "deg" },
      }),
    }),
  });
