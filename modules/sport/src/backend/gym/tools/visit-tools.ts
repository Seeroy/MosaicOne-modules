import {
  callLine,
  defineTool,
  describeWhen,
  type ToolDefinition,
  type ToolRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import { Id } from "../../../shared/input.ts";
import { CheckInInput, LogVisitInput, SaveVisitInput } from "../../../shared/gym/input.ts";
import { heldBy, todayOf } from "../actions/held.ts";
import {
  changeVisit,
  type Marked,
  markVisit,
  mustVisit,
  removeVisit,
  undoMark,
} from "../actions/visits.ts";
import { membershipLine, visitLine, visitView, workoutsOf } from "../present.ts";
import { titleOf } from "../../present.ts";
import { visitPreview } from "../preview.ts";
import type { Services } from "../../services.ts";
import { gymWordsOf } from "../words.ts";
import { LABELS } from "../../tools/labels.ts";
import { MarkedSnapshot } from "./snapshots.ts";
import { undoable } from "./undoable.ts";

export function visitTools(services: Services): ToolDefinition[] {
  const dayLine = (ctx: ToolRunContext, day: string | undefined): string =>
    describeWhen(day ?? todayOf(services, ctx), ctx.timeZone, ctx.locale);

  /** the visit as it stands and what is left of the membership it went to */
  const written = async ({ visitId }: Marked, ctx: ToolRunContext) => {
    const visit = await mustVisit(services, ctx.userId, visitId);
    const [memberships, workouts] = await Promise.all([
      heldBy(services, ctx),
      workoutsOf(services, ctx.userId, [visit]),
    ]);
    const charged = memberships.find((held) => held.membership.id === visit.membershipId);
    return {
      ...visitLine(visitView(visit, { memberships, workouts, locale: ctx.locale })),
      membership: charged ? membershipLine(charged, ctx.locale) : null,
    };
  };

  const reversible = <Input>(
    name: string,
    run: (input: Input, ctx: ToolRunContext) => Promise<Marked>,
  ) =>
    undoable(services, name, MarkedSnapshot, {
      run,
      back: (done, ctx) => undoMark(services, ctx, done),
      answer: written,
    });

  const checkIn = defineTool({
    name: "sport.check_in",
    label: LABELS.checkIn,
    summary: ({ input, ctx }) => callLine(LABELS.checkIn, ctx.locale, dayLine(ctx, input.date)),
    description:
      "Mark that the owner was at the gym, with no exercises told: `был в зале`, `вчера ходил на тренировку в клуб`. The visit is charged to the membership by itself. When exercises, weights or distances are told use sport.log_visit. Can be undone",
    kind: "write",
    reversible: true,
    input: CheckInInput,
    ...reversible<z.output<typeof CheckInInput>>("check_in", (input, ctx) =>
      markVisit(services, ctx, input),
    ),
  });

  const log = defineTool({
    name: "sport.log_visit",
    label: LABELS.logVisit,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.logVisit,
        ctx.locale,
        input.workout?.exercises?.map((item) => item.name).join(", ") || dayLine(ctx, input.date),
      ),
    description:
      "A visit to the gym together with what was done there: `был в зале, присед 5 по 5 на 80` is workout.exercises [{name: Приседания, sets: [{count: 5, reps: 5, weight: 80}]}]. It writes the visit, charges the membership and puts the workout into the workout journal, so do not call sport.log_workout for the same. If that day already has a visit without a workout, the workout joins it. The owner reads the draft and confirms it",
    kind: "write",
    input: LogVisitInput,
    preview: ({ input, ctx }) => visitPreview(services, ctx, input),
    run: async ({ input, ctx }) => written(await markVisit(services, ctx, input), ctx),
  });

  const save = defineTool({
    name: "sport.save_visit",
    label: LABELS.saveVisit,
    summary: async ({ input, ctx }) => {
      const day = input.id ? (await mustVisit(services, ctx.userId, input.id)).date : input.date;
      return callLine(input.id ? LABELS.saveVisit : LABELS.checkIn, ctx.locale, dayLine(ctx, day));
    },
    description:
      "Change a visit by its id: the time, the note, link a done workout of that day by workoutId (null unlinks), or move it within the last two days. The form of the screen also marks visits with it; for what the owner tells use sport.check_in or sport.log_visit. Can be undone",
    kind: "write",
    reversible: true,
    input: SaveVisitInput,
    ...reversible<z.output<typeof SaveVisitInput>>("save_visit", ({ id, ...fields }, ctx) =>
      id ? changeVisit(services, ctx, id, fields) : markVisit(services, ctx, fields),
    ),
  });

  const remove = defineTool({
    name: "sport.remove_visit",
    label: LABELS.removeVisit,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.removeVisit,
        ctx.locale,
        dayLine(ctx, (await mustVisit(services, ctx.userId, input.id)).date),
      ),
    description:
      "Delete a visit marked by mistake: it returns to the membership, and a workout written together with it is deleted from the journal",
    kind: "destructive",
    input: z.object({ id: Id }),
    preview: async ({ input, ctx }) => {
      const visit = await mustVisit(services, ctx.userId, input.id);
      const words = gymWordsOf(ctx.locale);
      const [owned] = visit.ownsWorkout ? await workoutsOf(services, ctx.userId, [visit]) : [];
      const workout = owned ? words.removeOwned(titleOf(owned, ctx.locale)) : "";
      return { kind: "summary", text: `${words.removeVisit(visit.date)}${workout}` };
    },
    run: ({ input, ctx }) => removeVisit(services, ctx, input.id),
  });

  return [checkIn, log, save, remove];
}
