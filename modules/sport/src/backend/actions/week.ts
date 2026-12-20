import { type OwnerContext, todayIn, utcToLocal, zonedToUtc } from "@mosaic/sdk";
import { workoutKindOf } from "../../domain/kind.ts";
import { loadOf } from "../../domain/load.ts";
import type { Program, Workout } from "../../domain/model.ts";
import { type Gap, outlookOf, planWeek, type Wanted } from "../../domain/planner.ts";
import { usualBefore } from "../../domain/weekly.ts";
import { shiftDay, weekStart } from "../../shared/days.ts";
import type { PlannedSession } from "../../shared/input.ts";
import type { Proposal } from "../../shared/contract.ts";
import type { WorkoutKind } from "../../shared/kinds.ts";
import type { Services } from "../services.ts";
import { readSettings, type Settings } from "../settings.ts";
import type { Stores } from "../stores/index.ts";
import { wordsOf } from "../words.ts";
import { newRecord, sessionOf } from "./workouts.ts";

const DAYS = 7;
const GAPS = 50;
const HISTORY_DAYS = 35;

/** the sessions of the programme the window does not hold yet */
const ofProgram = (program: Program, window: readonly Workout[]): Wanted[] =>
  program.days
    .filter(
      (day) => !window.some((item) => item.programId === program.id && item.programDay === day.key),
    )
    .map((day) => ({
      title: day.name,
      kind: workoutKindOf(day.exercises.flatMap((exercise) => exercise.kind ?? [])),
      minutes: day.minutes,
      weekday: day.weekday,
      time: day.time,
      program: { id: program.id, day: day.key },
    }));

function favouriteKind(history: readonly Workout[]): WorkoutKind {
  const counted = Map.groupBy(
    history.filter((item) => item.status === "done"),
    (item) => item.kind,
  );
  const [first] = [...counted].toSorted(([, a], [, b]) => b.length - a.length);
  return first?.[0] ?? "strength";
}

/** with no programme: as many sessions of the usual kind as the week still lacks */
function usualOnes(
  window: readonly Workout[],
  history: readonly Workout[],
  settings: Settings,
  locale: string,
  sessions: number | undefined,
): Wanted[] {
  const held = window.filter((item) => item.status !== "skipped").length;
  const missing = Math.max(0, (sessions ?? settings.weeklySessions) - held);
  const kind = favouriteKind(history);
  return Array.from({ length: missing }, () => ({
    title: wordsOf(locale).kinds[kind],
    kind,
    minutes: settings.sessionMinutes,
    weekday: null,
    time: null,
    program: null,
  }));
}

async function freeGaps(
  services: Services,
  who: OwnerContext,
  from: string,
  minutes: number,
  settings: Settings,
): Promise<Gap[] | null> {
  const opens = zonedToUtc(`${from}T00:00`, who.timeZone);
  const now = services.now();
  try {
    const slots = await services.ctx.calendar.freeSlots({
      userId: who.userId,
      from: (opens > now ? opens : now).toISOString(),
      to: zonedToUtc(`${shiftDay(from, DAYS)}T00:00`, who.timeZone).toISOString(),
      minutes,
      dayStart: settings.dayStart,
      dayEnd: settings.dayEnd,
      limit: GAPS,
    });
    return slots.map((slot) => {
      const start = utcToLocal(new Date(slot.start), who.timeZone);
      const end = utcToLocal(new Date(slot.end), who.timeZone);
      const date = start.slice(0, 10);
      return { date, start: start.slice(11), end: end.startsWith(date) ? end.slice(11) : "23:59" };
    });
  } catch (error: unknown) {
    services.ctx.logger.warn("the calendar could not be read, the week is planned without times", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

/** The seven days from `from` filled in code: free time of the calendar and the load, no model */
export async function proposeWeek(
  services: Services,
  who: OwnerContext,
  request: { from?: string | undefined; sessions?: number | undefined },
): Promise<Proposal> {
  const today = todayIn(who.timeZone, services.now());
  const from = request.from && request.from > today ? request.from : today;
  const [workouts, programs, settings] = await Promise.all([
    services.workouts.list(who.userId, { from: shiftDay(weekStart(from), -HISTORY_DAYS) }),
    services.programs.list(who.userId),
    readSettings(services.ctx),
  ]);
  const end = shiftDay(from, DAYS);
  const window = workouts.filter((item) => item.date >= from && item.date < end);
  const held = window.filter((item) => item.status !== "skipped");
  const program = programs.find((item) => item.active) ?? null;
  const wanted = program
    ? ofProgram(program, window)
    : usualOnes(window, workouts, settings, who.locale, request.sessions);
  const gaps =
    wanted.length === 0
      ? []
      : await freeGaps(
          services,
          who,
          from,
          Math.min(...wanted.map((item) => item.minutes)),
          settings,
        );
  const plan = planWeek({
    from,
    days: DAYS,
    wanted,
    taken: held.map((item) => item.date),
    gaps,
    preferredTime: settings.preferredTime,
  });
  return {
    from,
    program: program?.name ?? null,
    sessions: plan.placed,
    unplaced: plan.unplaced,
    load: outlookOf(
      plan.placed,
      held.reduce((sum, item) => sum + loadOf(item), 0),
      usualBefore(workouts, weekStart(from))?.load ?? null,
    ),
    calendarRead: gaps !== null,
  };
}

/** writes the sessions as planned workouts; a day that already holds the same one is left alone */
export async function writePlan(
  stores: Stores,
  who: OwnerContext,
  sessions: readonly PlannedSession[],
  today: string,
): Promise<string[]> {
  const ids: string[] = [];
  for (const session of sessions) {
    const there = await stores.workouts.list(who.userId, {
      from: session.date,
      to: shiftDay(session.date, 1),
    });
    const same = there.some((item) =>
      session.program
        ? item.programId === session.program.id && item.programDay === session.program.day
        : item.status === "planned" && item.time === session.time && item.title === session.title,
    );
    if (same || session.date < today) continue;
    // a programme edited since the proposal may no longer hold the session
    const ref = session.program
      ? await sessionOf(stores, who.userId, session.program).then(
          () => session.program ?? undefined,
          () => undefined,
        )
      : undefined;
    const record = await newRecord(
      stores,
      who,
      {
        date: session.date,
        time: session.time,
        title: session.title,
        minutes: session.minutes,
        status: "planned",
        ...(ref ? { program: ref } : { kind: session.kind }),
      },
      today,
    );
    ids.push(await stores.workouts.insert(who.userId, record));
  }
  return ids;
}

export async function acceptWeek(
  services: Services,
  who: OwnerContext,
  sessions: readonly PlannedSession[],
): Promise<string[]> {
  const today = todayIn(who.timeZone, services.now());
  const ids = await services.atomically((stores) => writePlan(stores, who, sessions, today));
  if (ids.length > 0) await services.changed(who.userId);
  return ids;
}
