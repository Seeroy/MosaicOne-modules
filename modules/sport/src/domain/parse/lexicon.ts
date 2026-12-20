import type { ExerciseKind } from "../../shared/kinds.ts";
import { nameKey } from "../../shared/names.ts";

export interface KnownExercise {
  ru: string;
  en: string;
  kind: ExerciseKind;
  /** other ways it is said, verb forms among them */
  also: readonly string[];
}

const known = (ru: string, en: string, kind: ExerciseKind, ...also: string[]): KnownExercise => ({
  ru,
  en,
  kind,
  also,
});

export const LEXICON: readonly KnownExercise[] = [
  known(
    "Приседания",
    "Squat",
    "strength",
    "присед",
    "приседы",
    "приседал",
    "приседала",
    "присел",
    "присела",
    "приседаний",
    "squats",
  ),
  known("Жим лёжа", "Bench press", "strength", "жим лежа", "жал лежа", "жала лежа", "bench"),
  known("Жим стоя", "Overhead press", "strength", "армейский жим", "ohp"),
  known("Становая тяга", "Deadlift", "strength", "становая", "становую", "становой", "deadlifts"),
  known("Тяга в наклоне", "Barbell row", "strength", "тяга штанги в наклоне"),
  known(
    "Подтягивания",
    "Pull-ups",
    "strength",
    "подтягиваний",
    "подтягивание",
    "подтянулся",
    "подтянулась",
    "pull ups",
    "pullups",
    "pull up",
  ),
  known(
    "Отжимания",
    "Push-ups",
    "strength",
    "отжиманий",
    "отжимание",
    "отжался",
    "отжалась",
    "push ups",
    "pushups",
    "push up",
  ),
  known("Отжимания на брусьях", "Dips", "strength", "брусья", "брусьях"),
  known("Выпады", "Lunges", "strength", "выпадов", "lunge"),
  known("Скручивания", "Crunches", "strength", "пресс", "скручиваний", "crunch"),
  known("Планка", "Plank", "strength", "планку", "планке"),
  known(
    "Бег",
    "Running",
    "run",
    "бегом",
    "бегал",
    "бегала",
    "пробежка",
    "пробежку",
    "пробежал",
    "пробежала",
    "пробежки",
    "run",
    "ran",
    "jog",
  ),
  known(
    "Велосипед",
    "Cycling",
    "bike",
    "вело",
    "велосипеде",
    "на велике",
    "велик",
    "велотренажер",
    "велотренировка",
    "bike",
    "ride",
    "cycled",
  ),
  known(
    "Плавание",
    "Swimming",
    "swim",
    "плавал",
    "плавала",
    "поплавал",
    "поплавала",
    "проплыл",
    "проплыла",
    "бассейн",
    "бассейне",
    "swim",
    "swam",
  ),
  known(
    "Ходьба",
    "Walking",
    "walk",
    "ходьбы",
    "прогулка",
    "прогулку",
    "гулял",
    "гуляла",
    "прошел",
    "прошла",
    "walk",
    "walked",
  ),
  known("Йога", "Yoga", "yoga", "йогу", "йоги", "йогой"),
  known("Растяжка", "Stretching", "yoga", "растяжку", "растяжки", "stretch"),
  known("Эллипс", "Elliptical", "cardio", "эллипсе", "эллиптический тренажер"),
  known("Гребля", "Rowing", "cardio", "гребной тренажер", "греб", "rower"),
  known("Скакалка", "Jump rope", "cardio", "скакалке", "скакалку"),
  known("Футбол", "Football", "game", "футболе", "soccer"),
  known("Баскетбол", "Basketball", "game", "баскетболе"),
  known("Волейбол", "Volleyball", "game", "волейболе"),
  known("Теннис", "Tennis", "game", "теннисе"),
];

const formsOf = (item: KnownExercise): string[] => [item.ru, item.en, ...item.also].map(nameKey);

const BY_FORM = new Map(LEXICON.flatMap((item) => formsOf(item).map((form) => [form, item])));

/** the exercise a name means, only when the whole name is one of its forms */
export const knownExercise = (name: string): KnownExercise | undefined =>
  BY_FORM.get(nameKey(name));

export const sameExercise = (a: string, b: string): boolean => {
  const first = nameKey(a);
  const second = nameKey(b);
  if (first === second) return true;
  const item = BY_FORM.get(first);
  return item !== undefined && item === BY_FORM.get(second);
};

export const mentionsExercise = (text: string): boolean => {
  const padded = ` ${nameKey(text)} `;
  return [...BY_FORM.keys()].some((form) => padded.includes(` ${form} `));
};
