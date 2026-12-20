import { kindFromSets } from "../../domain/kind.ts";
import type { Program } from "../../domain/model.ts";
import { knownExercise } from "../../domain/parse/lexicon.ts";
import { expandSets } from "../../domain/sets.ts";
import { SportError } from "../errors.ts";
import type { ExerciseInput, ProgramDay, ProgramFields } from "../../shared/input.ts";
import { nameKey } from "../../shared/names.ts";
import type { Services } from "../services.ts";

const newKey = (): string => crypto.randomUUID().slice(0, 8);

/** a template says what each exercise is, so a week can be weighed before anything is done */
const withKind = (exercise: ExerciseInput): ExerciseInput => ({
  ...exercise,
  kind:
    exercise.kind ?? knownExercise(exercise.name)?.kind ?? kindFromSets(expandSets(exercise.sets)),
});

/** sessions keep their keys, so workouts planned from them stay tied to them */
function keyed(days: ProgramFields["days"]): ProgramDay[] {
  const used = new Set<string>();
  return days.map((day) => {
    const key = day.key && !used.has(day.key) ? day.key : newKey();
    used.add(key);
    return { ...day, key, exercises: day.exercises.map(withKind) };
  });
}

export async function mustProgram(
  services: Services,
  userId: string,
  id: string,
): Promise<Program> {
  const program = await services.programs.get(userId, id);
  if (!program)
    throw new SportError("SPORT_NOT_FOUND", "no such programme, sport.programs lists them");
  return program;
}

export async function saveProgram(
  services: Services,
  userId: string,
  input: ProgramFields & { id?: string | undefined },
): Promise<{ program: Program; before: Program | null; retired: string | null }> {
  const before = input.id ? await mustProgram(services, userId, input.id) : null;
  const others = (await services.programs.list(userId)).filter((item) => item.id !== before?.id);
  if (others.some((item) => nameKey(item.name) === nameKey(input.name))) {
    throw new SportError("SPORT_NAME_TAKEN");
  }
  const fields = {
    name: input.name,
    note: input.note,
    // the first programme is the one to plan from unless the owner says otherwise
    active: input.active ?? before?.active ?? others.length === 0,
    days: keyed(input.days),
  };
  const id = await services.atomically(async (stores) => {
    if (!before) return stores.programs.insert(userId, fields);
    await stores.programs.replace(userId, { id: before.id, ...fields });
    return before.id;
  });
  await services.changed(userId);
  const retired = fields.active ? (others.find((item) => item.active)?.id ?? null) : null;
  return { program: await mustProgram(services, userId, id), before, retired };
}

/** what a save did taken back, the programme it took the place of plans the week again */
export async function undoProgram(
  services: Services,
  userId: string,
  done: { id: string; before: Program | null; retired: string | null },
): Promise<void> {
  await services.atomically(async ({ programs }) => {
    if (!done.before) await programs.remove(userId, done.id);
    else if (await programs.get(userId, done.id)) await programs.replace(userId, done.before);
    else await programs.insert(userId, done.before, done.id);
    const retired = done.retired ? await programs.get(userId, done.retired) : null;
    if (retired) await programs.replace(userId, { ...retired, active: true });
  });
  await services.changed(userId);
}

export async function removeProgram(
  services: Services,
  userId: string,
  id: string,
): Promise<boolean> {
  const removed = await services.programs.remove(userId, id);
  if (removed) await services.changed(userId);
  return removed;
}
