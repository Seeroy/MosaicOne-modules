import { shiftDay } from "../../shared/days.ts";
import {
  type ExerciseInput,
  type SetData,
  SetSchema,
  type WorkoutFields,
} from "../../shared/input.ts";
import { MAX_EXERCISES, MAX_SETS } from "../../shared/limits.ts";
import { kindFromSets } from "../kind.ts";
import { sameExercise } from "./lexicon.ts";
import { effortOf, heartRateOf, loneCountOf, measuresOf, startOf } from "./measures.ts";
import { type NamedExercise, nameIn } from "./name.ts";
import { normalized } from "./normalize.ts";
import { scanner } from "./scanner.ts";
import { segmentsOf } from "./segments.ts";

export interface ParsedWorkout {
  fields: WorkoutFields & { exercises: ExerciseInput[] };
  /** pieces of the text nothing could be told from */
  unparsed: string[];
}

export interface ParseContext {
  today: string;
  locale: string;
}

const DAY_WORDS = [
  [/(?<![а-яa-z])(позавчера|day before yesterday)(?![а-яa-z])/, -2],
  [/(?<![а-яa-z])(вчера|yesterday)(?![а-яa-z])/, -1],
  [/(?<![а-яa-z])(послезавтра|day after tomorrow)(?![а-яa-z])/, 2],
  [/(?<![а-яa-z])(завтра|tomorrow)(?![а-яa-z])/, 1],
] as const;

const WHOLE = /(?<![а-яa-z])(всего|вся тренировка|total|overall)(?![а-яa-z])/;

/** what the patterns left untouched as it was typed, so a name keeps its ё; an emoji counts as two, as in `rest` */
const leftOf = (original: string, rest: string): string =>
  original.replace(/[\s\S]/g, (char, index: number) => (rest[index] === " " ? " " : char));

const fits = (set: SetData): boolean => SetSchema.safeParse(set).success;

interface Segment {
  text: string;
  named: NamedExercise | null;
  sets: SetData[];
  weight: number | null;
  spare: number;
  whole: boolean;
  time: string | null;
  hr: number | null;
  effort: number | null;
}

function readSegment(text: string, locale: string): Segment {
  const scan = scanner(normalized(text));
  const whole = scan.take(WHOLE) !== null;
  const hr = heartRateOf(scan);
  const effort = effortOf(scan);
  const time = startOf(scan);
  const measured = measuresOf(scan);
  const sets = measured.sets.filter(fits);
  const weight =
    measured.weight !== null && fits({ weight: measured.weight }) ? measured.weight : null;
  const count = measured.sets.length === 0 && measured.weight === null ? loneCountOf(scan) : null;
  const named = nameIn(leftOf(text, scan.rest()), locale);
  return {
    text,
    named,
    sets: count !== null && named ? [{ reps: count }] : sets,
    weight,
    spare: measured.spare,
    whole,
    time,
    hr,
    effort,
  };
}

const measuredIn = (segment: Segment): boolean =>
  segment.sets.length > 0 || segment.weight !== null;

/** `бег 3 км, за 18 минут`: the second piece finishes the set before it */
function completes(last: SetData, next: SetData): boolean {
  const added = Object.keys(next);
  return (
    added.every((key) => key === "seconds" || key === "distance") &&
    !added.some((key) => key in last) &&
    last.reps === undefined
  );
}

function continued(exercise: ExerciseInput, segment: Segment): void {
  const [only, ...others] = segment.sets;
  const last = exercise.sets.at(-1);
  if (only && last && others.length === 0 && completes(last, only)) {
    Object.assign(last, only);
  } else {
    exercise.sets.push(...segment.sets);
  }
  if (segment.weight !== null) {
    exercise.sets = exercise.sets.map((set) => ({ weight: segment.weight ?? undefined, ...set }));
  }
}

const exerciseOf = (named: NamedExercise, segment: Segment): ExerciseInput => {
  const sets = segment.weight === null ? segment.sets : [{ weight: segment.weight }];
  return { name: named.name.slice(0, 80), kind: named.known?.kind ?? kindFromSets(sets), sets };
};

/** the day is told once and read for the whole text, so its word is blanked out of a piece */
function withoutDay(piece: string): string {
  const flat = normalized(piece);
  return DAY_WORDS.reduce((text, [pattern]) => {
    const match = pattern.exec(flat);
    if (!match) return text;
    const end = match.index + match[0].length;
    return text.slice(0, match.index) + " ".repeat(match[0].length) + text.slice(end);
  }, piece);
}

/** a description in words into the fields of a workout, with no model: what it cannot tell it hands back */
export function parseWorkout(text: string, { today, locale }: ParseContext): ParsedWorkout {
  const flat = normalized(text);
  const day = DAY_WORDS.find(([pattern]) => pattern.test(flat));
  const exercises: ExerciseInput[] = [];
  const unparsed: string[] = [];
  const fields: WorkoutFields = {};
  let seconds = 0;

  for (const piece of segmentsOf(text)) {
    const segment = readSegment(withoutDay(piece), locale);
    const { named } = segment;
    if (segment.time) fields.time = segment.time;
    if (segment.hr !== null) fields.avgHr = segment.hr;
    if (segment.effort !== null) fields.effort = segment.effort;
    seconds += segment.spare;
    const previous = exercises.at(-1);
    const onlyTime = segment.sets.every((set) => Object.keys(set).join() === "seconds");

    if (segment.whole && !named && onlyTime && segment.sets.length > 0) {
      seconds += segment.sets.reduce((sum, set) => sum + (set.seconds ?? 0), 0);
    } else if (named && (named.known || measuredIn(segment))) {
      if (previous && sameExercise(previous.name, named.name)) continued(previous, segment);
      else exercises.push(exerciseOf(named, segment));
    } else if (!named && measuredIn(segment) && previous) {
      continued(previous, segment);
    } else if (!named && onlyTime && segment.sets.length === 1) {
      seconds += segment.sets[0]?.seconds ?? 0;
    } else if (named || measuredIn(segment)) {
      unparsed.push(piece);
    }
  }

  return {
    fields: {
      ...fields,
      ...(day && { date: shiftDay(today, day[1]) }),
      ...(seconds >= 60 && { minutes: Math.min(1440, Math.round(seconds / 60)) }),
      exercises: exercises.slice(0, MAX_EXERCISES).map((exercise) => ({
        ...exercise,
        sets: exercise.sets.slice(0, MAX_SETS),
      })),
    },
    unparsed,
  };
}
