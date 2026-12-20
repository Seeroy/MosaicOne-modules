import {
  defineEntity,
  defineView,
  describeWhen,
  type ModuleDraftInfo,
  todayIn,
  type UiNode,
} from "@mosaic/sdk";
import { z } from "zod";
import { categoryOf } from "../domain/classify.ts";
import { formatMinutes } from "../shared/duration.ts";
import { type Report, ReportSchema } from "../shared/input.ts";
import { UNSORTED } from "../shared/kinds.ts";
import { nameKey } from "../shared/names.ts";
import { readBook } from "./actions/book.ts";
import { checkReport, writeReport } from "./actions/usage.ts";
import type { ScreenTimeDb } from "./db.ts";
import { rememberOwner } from "./owner.ts";
import { REPORT_SAVED, type Services } from "./services.ts";
import { createStores } from "./stores/index.ts";
import { deviceName, sliceName, wordsOf } from "./words.ts";

const NAME = "report";
const CARD = "screentime.report-card";

const listed = (report: Report): number =>
  report.items.reduce((total, item) => total + item.minutes, 0);

export const totalOf = (report: Report): number =>
  Math.max(report.totalMinutes ?? 0, listed(report));

/** one draft waits per day and device, a newer reading takes the place of the old */
export async function offerReport(
  services: Services,
  userId: string,
  report: Report,
): Promise<ModuleDraftInfo> {
  const key = `draft:${report.date}:${report.device}`;
  const old = await services.ctx.kv.get(userId, key);
  if (typeof old === "string") await services.ctx.drafts.discard(userId, old);
  const draft = await services.ctx.drafts.create({
    userId,
    entity: NAME,
    payload: z.record(z.string(), z.json()).parse(JSON.parse(JSON.stringify(report))),
  });
  await services.ctx.kv.set(userId, key, draft.id);
  return draft;
}

export const reportEntity = (services: Services) =>
  defineEntity<typeof ReportSchema, ScreenTimeDb>({
    name: NAME,
    title: { ru: "Экранное время за день", en: "Screen time of a day" },
    schema: ReportSchema,
    card: CARD,
    events: { created: REPORT_SAVED, updated: REPORT_SAVED },
    evaluate: async (ctx, report) => {
      const before = await services.usage.record(ctx.userId, report.date, report.device);
      return before ? { note: wordsOf(ctx.locale).merged } : {};
    },
    commit: async (ctx, report, tx) => {
      checkReport(report, todayIn(ctx.timeZone, services.now()));
      // the event of a saved draft carries no language and no zone, the warning needs both
      await rememberOwner(services, ctx);
      const { record } = await writeReport(
        createStores(tx),
        ctx.userId,
        report,
        "screenshot",
        "merge",
      );
      return { id: report.date, updated: record !== null };
    },
  });

export const reportCard = (services: Services) =>
  defineView({
    id: CARD,
    title: { ru: "Экранное время", en: "Screen time" },
    params: ReportSchema,
    load: async ({ params, ctx }) => ({ report: params, ctx, book: await readBook(services, ctx) }),
    render: ({ report, ctx, book }, t): UiNode => ({
      type: "card",
      title: t("view.report"),
      sub: `${describeWhen(report.date, ctx.timeZone, ctx.locale)}, ${deviceName(report.device, ctx.locale)}`,
      children: [
        { type: "stat", label: t("view.total"), value: formatMinutes(totalOf(report), ctx.locale) },
        {
          type: "list",
          items: report.items
            .toSorted((left, right) => right.minutes - left.minutes)
            .map((item) => ({
              type: "row",
              icon: "clock",
              title: item.name,
              note: sliceName(
                categoryOf(nameKey(item.name), book.rules) ?? UNSORTED,
                book.categories,
                ctx.locale,
              ),
              meta: formatMinutes(item.minutes, ctx.locale),
            })),
        },
      ],
    }),
  });
