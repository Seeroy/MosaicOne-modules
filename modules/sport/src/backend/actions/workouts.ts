import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { workoutKindOf } from "../../domain/kind.ts";
import type { Program, Workout } from "../../domain/model.ts";
import { SportError } from "../errors.ts";
import type { ProgramDay, ProgramRef, WorkoutFields } from "../../shared/input.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import type { WorkoutRecord } from "../stores/workout-store.ts";
import { entriesOf } from "./exercises.ts";

export type WorkoutDraft = WorkoutFields & { program?: ProgramRef | undefined };

export interface Origin {
  source: string;
  sourceKey: string | null;
}

const OWN: Origin = { source: "owner", sourceKey: null };

export async function sessionOf(
  stores: Stores,
  userId: string,
  ref: ProgramRef,
): Promise<{ program: Program; day: ProgramDay }> {
  const program = await stores.programs.get(userId, ref.id);
  const day = program?.days.find((item) => item.key === ref.day);
  if (!program || !day) {
    throw new SportError("SPORT_NOT_FOUND", "no such session, sport.programs lists them");
  }
  return { program, day };
}

const pick = <Value>(told: Value | undefined, before: Value): Value =>
  told === undefined ? before : told;

const blank = (date: string, origin: Origin): WorkoutRecord => ({
  date,
  time: null,
  title: "",
  kind: "other",
  status: "done",
  minutes: null,
  effort: null,
  avgHr: null,
  maxHr: null,
  note: "",
  programId: null,
  programDay: null,
  ...origin,
  entries: [],
});

/** a session of a programme as the start of a workout */
const fromSession = (base: WorkoutRecord, program: Program, day: ProgramDay): WorkoutRecord => ({
  ...base,
  title: day.name,
  time: day.time,
  minutes: day.minutes,
  programId: program.id,
  programDay: day.key,
});

/** what the owner told laid over what there was; what they left out stays */
async function recorded(
  stores: Stores,
  who: OwnerContext,
  base: WorkoutRecord,
  fields: WorkoutFields,
  today: string,
): Promise<WorkoutRecord> {
  const date = fields.date ?? base.date;
  const entries = fields.exercises ? await entriesOf(stores, who, fields.exercises) : null;
  const status = pick(fields.status, base.status);
  if (status === "done" && date > today) throw new SportError("SPORT_FUTURE_DONE");
  const kind =
    fields.kind ??
    (entries && entries.length > 0 ? workoutKindOf(entries.map((entry) => entry.kind)) : base.kind);
  return {
    ...base,
    date,
    status,
    kind,
    time: pick(fields.time, base.time),
    title: pick(fields.title, base.title),
    minutes: pick(fields.minutes, base.minutes),
    effort: pick(fields.effort, base.effort),
    avgHr: pick(fields.avgHr, base.avgHr),
    maxHr: pick(fields.maxHr, base.maxHr),
    note: pick(fields.note, base.note),
    entries: entries ? entries.map(({ kind: _kind, ...entry }) => entry) : base.entries,
  };
}

/** a new workout as it would be written, with the exercises it names added to the catalogue */
export async function newRecord(
  stores: Stores,
  who: OwnerContext,
  draft: WorkoutDraft,
  today: string,
  origin: Origin = OWN,
): Promise<WorkoutRecord> {
  const { program: ref, ...fields } = draft;
  const date = fields.date ?? today;
  let base: WorkoutRecord = { ...blank(date, origin), status: date > today ? "planned" : "done" };
  let told: WorkoutFields = fields;
  if (ref) {
    const { program, day } = await sessionOf(stores, who.userId, ref);
    base = fromSession(base, program, day);
    told = { ...fields, exercises: fields.exercises ?? day.exercises };
    // the length of a plan is a wish, a done workout lasted what the owner says
    if ((fields.status ?? base.status) === "done") base.minutes = null;
  }
  return recorded(stores, who, base, told, today);
}

export async function mustWorkout(
  services: Services,
  userId: string,
  id: string,
): Promise<Workout> {
  const workout = await services.workouts.get(userId, id);
  if (!workout)
    throw new SportError("SPORT_NOT_FOUND", "no such workout, sport.journal lists them");
  return workout;
}

export async function addWorkout(
  services: Services,
  who: OwnerContext,
  draft: WorkoutDraft,
  origin?: Origin,
): Promise<Workout> {
  const today = todayIn(who.timeZone, services.now());
  const id = await services.atomically(async (stores) =>
    stores.workouts.insert(who.userId, await newRecord(stores, who, draft, today, origin)),
  );
  await services.changed(who.userId);
  return mustWorkout(services, who.userId, id);
}

export async function changeWorkout(
  services: Services,
  who: OwnerContext,
  id: string,
  fields: WorkoutFields,
): Promise<Workout> {
  const before = await mustWorkout(services, who.userId, id);
  const today = todayIn(who.timeZone, services.now());
  await services.atomically(async (stores) => {
    const next = await recorded(stores, who, recordOf(before), fields, today);
    await stores.workouts.replace(who.userId, id, next);
  });
  await services.changed(who.userId);
  return mustWorkout(services, who.userId, id);
}

/** the plan happened: a day still to come becomes today */
export async function completeWorkout(
  services: Services,
  who: OwnerContext,
  id: string,
  results: WorkoutFields,
): Promise<Workout> {
  const before = await mustWorkout(services, who.userId, id);
  const today = todayIn(who.timeZone, services.now());
  const date = results.date ?? (before.date > today ? today : before.date);
  return changeWorkout(services, who, id, { ...results, date, status: "done" });
}

export const recordOf = ({ id: _id, entries, ...workout }: Workout): WorkoutRecord => ({
  ...workout,
  entries: entries.map(({ exerciseId, sets, note }) => ({ exerciseId, sets, note })),
});

/** puts a workout back as a snapshot has it, whether it was changed or deleted since */
export async function restoreWorkout(
  services: Services,
  userId: string,
  id: string,
  record: WorkoutRecord,
): Promise<void> {
  await services.atomically(async (stores) => {
    // the programme may have been deleted meanwhile
    const program = record.programId ? await stores.programs.get(userId, record.programId) : null;
    const kept = program ? record : { ...record, programId: null, programDay: null };
    if (await stores.workouts.get(userId, id)) await stores.workouts.replace(userId, id, kept);
    else await stores.workouts.insert(userId, kept, id);
  });
  await services.changed(userId);
}

export async function removeWorkout(
  services: Services,
  userId: string,
  id: string,
): Promise<boolean> {
  const removed = await services.workouts.remove(userId, id);
  if (removed) await services.changed(userId);
  return removed;
}
