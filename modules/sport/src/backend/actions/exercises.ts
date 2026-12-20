import { kindFromSets } from "../../domain/kind.ts";
import { knownExercise, sameExercise } from "../../domain/parse/lexicon.ts";
import type { Exercise } from "../../domain/model.ts";
import { expandSets } from "../../domain/sets.ts";
import { SportError } from "../errors.ts";
import type { ExerciseInput } from "../../shared/input.ts";
import type { ExerciseKind } from "../../shared/kinds.ts";
import { capitalized, nameKey } from "../../shared/names.ts";
import { MAX_ALIASES } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import type { EntryRecord } from "../stores/workout-store.ts";

/** the exercise of the catalogue a name means: by its name, another name of it, or what it is commonly called */
export const findExercise = (list: readonly Exercise[], name: string): Exercise | undefined =>
  list.find((exercise) => nameKey(exercise.name) === nameKey(name)) ??
  list.find((exercise) => exercise.aliases.some((alias) => nameKey(alias) === nameKey(name))) ??
  list.find((exercise) => sameExercise(exercise.name, name));

export interface ResolvedEntry extends EntryRecord {
  kind: ExerciseKind;
}

/** names of an input turned into exercises of the catalogue, new ones are added to it */
export async function entriesOf(
  stores: Stores,
  owner: { userId: string; locale: string },
  exercises: readonly ExerciseInput[],
): Promise<ResolvedEntry[]> {
  const list = await stores.exercises.list(owner.userId);
  const entries: ResolvedEntry[] = [];
  for (const input of exercises) {
    const sets = expandSets(input.sets);
    let exercise = findExercise(list, input.name);
    if (!exercise) {
      const known = knownExercise(input.name);
      exercise = await stores.exercises.add(owner.userId, {
        name: known ? (owner.locale === "en" ? known.en : known.ru) : capitalized(input.name),
        kind: input.kind ?? known?.kind ?? kindFromSets(sets),
        aliases: [],
      });
      list.push(exercise);
    }
    entries.push({ exerciseId: exercise.id, kind: exercise.kind, sets, note: input.note ?? "" });
  }
  return entries;
}

export async function mustExercise(
  services: Services,
  userId: string,
  nameOrId: string,
): Promise<Exercise> {
  const list = await services.exercises.list(userId);
  const found = list.find((exercise) => exercise.id === nameOrId) ?? findExercise(list, nameOrId);
  if (!found) {
    throw new SportError("SPORT_NOT_FOUND", `no exercise "${nameOrId}", sport.records lists them`);
  }
  return found;
}

export interface ExerciseChange {
  id: string;
  name?: string | undefined;
  kind?: ExerciseKind | undefined;
  aliases?: string[] | undefined;
}

export async function changeExercise(
  services: Services,
  userId: string,
  change: ExerciseChange,
): Promise<Exercise> {
  const list = await services.exercises.list(userId);
  const before = list.find((exercise) => exercise.id === change.id);
  if (!before) throw new SportError("SPORT_NOT_FOUND");
  const name = change.name ?? before.name;
  const clash = list.find(
    (other) => other.id !== before.id && nameKey(other.name) === nameKey(name),
  );
  if (clash) throw new SportError("SPORT_NAME_TAKEN", `merge into "${clash.name}" instead`);
  const next: Exercise = {
    id: before.id,
    name,
    kind: change.kind ?? before.kind,
    aliases: change.aliases ?? before.aliases,
  };
  await services.exercises.update(userId, next);
  await services.changed(userId);
  return next;
}

/** the history of `from` moves into `into`, which also answers to the old name afterwards */
export async function mergeExercises(
  services: Services,
  userId: string,
  from: string,
  into: string,
): Promise<Exercise> {
  const [source, target] = await Promise.all([
    mustExercise(services, userId, from),
    mustExercise(services, userId, into),
  ]);
  if (source.id === target.id) throw new SportError("SPORT_INVALID", "these are one exercise");
  const aliases = [...new Set([...target.aliases, source.name, ...source.aliases])];
  const merged = { ...target, aliases: aliases.slice(0, MAX_ALIASES) };
  await services.atomically(async (stores) => {
    await stores.exercises.absorb(userId, source.id, target.id);
    await stores.exercises.update(userId, merged);
  });
  await services.changed(userId);
  return merged;
}
