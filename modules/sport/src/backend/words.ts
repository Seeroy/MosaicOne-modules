import type { RecordType, WorkoutKind, WorkoutStatus } from "../shared/kinds.ts";
import type { PersonalRecord } from "../domain/records.ts";
import { formatSets, recordValue } from "../shared/format.ts";

export const dayMonth = (date: string): string => `${date.slice(8, 10)}.${date.slice(5, 7)}`;

interface Words {
  module: string;
  kinds: Record<WorkoutKind, string>;
  statuses: Record<WorkoutStatus, string>;
  records: Record<RecordType, string>;
  date: string;
  time: string;
  length: string;
  effort: string;
  heart: string;
  note: string;
  similar: string;
  similarText: string;
  more: (n: number) => string;
  today: (what: string) => string;
  notMarked: (n: number) => string;
  stillOpen: (what: string) => string;
  didIt: (what: string) => string;
  open: string;
  nothing: string;
  weekHead: (from: string) => string;
  logHint: string;
  removeWorkout: (what: string) => string;
  removeProgram: (name: string) => string;
  merge: (from: string, into: string, sessions: number) => string;
}

const RU: Words = {
  module: "Спорт",
  kinds: {
    strength: "Силовая",
    run: "Бег",
    bike: "Велосипед",
    swim: "Плавание",
    walk: "Ходьба",
    yoga: "Йога",
    cardio: "Кардио",
    game: "Игра",
    mixed: "Смешанная",
    other: "Тренировка",
  },
  statuses: { planned: "запланирована", done: "сделана", skipped: "пропущена" },
  records: {
    weight: "вес",
    e1rm: "расчётный максимум",
    volume: "объём за тренировку",
    reps: "повторы",
    distance: "дистанция",
    pace: "темп",
    duration: "время",
  },
  date: "День",
  time: "Начало",
  length: "Длительность",
  effort: "Тяжесть",
  heart: "Средний пульс",
  note: "Заметка",
  similar: "Похоже на запись",
  similarText: "в этот день уже есть тренировка с такими упражнениями",
  more: (n) => `и ещё ${n}`,
  today: (what) => `Тренировка сегодня: ${what}`,
  notMarked: (n) => `Не отмечено прошлых тренировок: ${n}`,
  stillOpen: (what) => `По плану сегодня было: ${what}`,
  didIt: (what) => `Сделано: ${what}`,
  open: "Открыть",
  nothing: "На этой неделе тренировок нет",
  weekHead: (from) => `Неделя с ${dayMonth(from)}:`,
  logHint: "Напишите так: /sport_log присед 5 по 5 на 80, потом 3 км бегом за 18 минут",
  removeWorkout: (what) => `Удалить тренировку ${what} вместе с подходами`,
  removeProgram: (name) => `Удалить программу «${name}». Записанные тренировки останутся`,
  merge: (from, into, sessions) =>
    `Перенести историю «${from}» (тренировок: ${sessions}) в «${into}» и убрать «${from}» из списка`,
};

const EN: Words = {
  module: "Sport",
  kinds: {
    strength: "Strength",
    run: "Run",
    bike: "Cycling",
    swim: "Swim",
    walk: "Walk",
    yoga: "Yoga",
    cardio: "Cardio",
    game: "Game",
    mixed: "Mixed",
    other: "Workout",
  },
  statuses: { planned: "planned", done: "done", skipped: "skipped" },
  records: {
    weight: "weight",
    e1rm: "estimated maximum",
    volume: "volume of a workout",
    reps: "repetitions",
    distance: "distance",
    pace: "pace",
    duration: "time",
  },
  date: "Day",
  time: "Start",
  length: "Length",
  effort: "Effort",
  heart: "Average heart rate",
  note: "Note",
  similar: "Looks logged",
  similarText: "that day already has a workout with these exercises",
  more: (n) => `and ${n} more`,
  today: (what) => `Workout today: ${what}`,
  notMarked: (n) => `Past workouts not marked: ${n}`,
  stillOpen: (what) => `Planned for today: ${what}`,
  didIt: (what) => `Done: ${what}`,
  open: "Open",
  nothing: "No workouts this week",
  weekHead: (from) => `Week of ${dayMonth(from)}:`,
  logHint: "Write it like this: /sport_log squat 5x5 80 kg, then run 3 km in 18 min",
  removeWorkout: (what) => `Delete the workout ${what} with its sets`,
  removeProgram: (name) => `Delete the programme "${name}". Logged workouts stay`,
  merge: (from, into, sessions) =>
    `Move the history of "${from}" (workouts: ${sessions}) into "${into}" and drop "${from}"`,
};

export const wordsOf = (locale: string): Words => (locale === "en" ? EN : RU);

/** `Приседания: 5x5 80 кг` */
export const exerciseText = (
  exercise: { name: string; sets: Parameters<typeof formatSets>[0] },
  locale: string,
): string => {
  const sets = formatSets(exercise.sets, locale);
  return sets === "" ? exercise.name : `${exercise.name}: ${sets}`;
};

export function recordText(record: PersonalRecord, locale: string): string {
  const value = recordValue(record, locale);
  const reps = record.type === "weight" ? record.set?.reps : undefined;
  return reps ? `${value} x ${reps}` : value;
}
