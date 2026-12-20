import { describeWhen } from "@mosaic/sdk";
import type { Finding } from "../domain/patterns.ts";
import type { ScoredNight } from "../domain/score.ts";
import type { Reason, Tonight } from "../domain/tonight.ts";
import { fromNoon } from "../shared/clock.ts";
import { formatMinutes } from "../shared/duration.ts";
import type { Factor, Level, Outside, ScorePart, Verdict } from "../shared/kinds.ts";

// text the module writes itself outside views: notifications, briefs, cards of tools, command replies

const RU = {
  module: "Сон",
  open: "Открыть",
  night: "Ночь",
  date: "Утро",
  bed: "Отбой",
  wake: "Подъём",
  asleep: "Сон",
  awake: "Без сна",
  awakenings: "Пробуждения",
  deep: "Глубокий",
  rem: "REM",
  light: "Лёгкий",
  heart: "Пульс средний",
  heartMin: "Пульс низший",
  feeling: "Самочувствие",
  note: "Заметка",
  score: "Оценка",
  levels: { good: "хорошо", fair: "средне", poor: "слабо" } satisfies Record<Level, string>,
  parts: {
    duration: "длительность",
    regularity: "регулярность",
    deep: "глубокий сон",
    continuity: "непрерывность",
  } satisfies Record<ScorePart, string>,
  factors: {
    workout: "после дня с тренировкой",
    hardWorkout: "после тяжёлой тренировки",
    lateWorkout: "после тренировки с 19:30",
    lateEvent: "после дел, кончившихся после 21:00",
    busyDay: "после дня с 6 часами событий и больше",
    earlyStart: "перед утром с событием до 09:00",
    weekend: "перед субботним и воскресным утром",
    lateBed: "при отбое после 00:30",
  } satisfies Record<Factor, string>,
  verdicts: {
    shorter: (diff: string) => `сон короче на ${diff}`,
    longer: (diff: string) => `сон длиннее на ${diff}`,
    worse: (diff: string) => `оценка ниже на ${diff}`,
    better: (diff: string) => `оценка выше на ${diff}`,
    laterBed: (diff: string) => `отбой позже на ${diff}`,
    earlierBed: (diff: string) => `отбой раньше на ${diff}`,
    same: () => "заметной разницы нет",
  } satisfies Record<Verdict, (diff: string) => string>,
  outside: { calendar: "календарь", sport: "спорт", tasks: "задачи" } satisfies Record<
    Outside,
    string
  >,
  points: (n: number) => `${n} из 100`,
  reasons: {
    event: (title: string, time: string) => `Завтра в ${time} «${title}»`,
    debt: (average: string) => `Последние ночи короче цели, в среднем ${average}: лечь пораньше`,
    load: "Сегодня тяжёлая тренировка: лечь пораньше",
    busyEvening: (title: string, until: string, sleep: string) =>
      `«${title}» до ${until}: раньше лечь вряд ли выйдет, тогда на сон останется ${sleep}`,
    workoutTomorrow: (start: string | null) =>
      start === null ? "Завтра запланирована тренировка" : `Завтра тренировка в ${start}`,
    easier: "Прошлая ночь была короткой: нагрузку завтра можно взять полегче",
    tasks: (count: number, time: string | null) =>
      `Задач к завтрашнему дню: ${count}${time === null ? "" : `, по оценкам ${time}`}`,
  },
  shortStreak:
    "Несколько коротких ночей подряд. Если так идёт долго или днём тяжело, это повод поговорить с врачом",
  coincidence: "Это совпадения в ваших записях, а не доказанная причина",
  bedBy: (bed: string, wake: string) => `Лечь до ${bed}, подъём в ${wake}`,
  lastNight: (time: string, score: number, level: string) =>
    `Ночь: ${time}, оценка ${score} (${level})`,
  logHint:
    "Напишите время отбоя и подъёма или длину сна: /sleep_log 23:30 7:15 4/5 или /sleep_log 7ч 20м вчера",
  unread: (pieces: string) => `Не разобрано: ${pieces}`,
  nothing: "Записей сна пока нет",
  draftWaiting: "Черновик ночи ждёт в карточке, запись появится после «Сохранить»",
  merged: "Эта ночь уже записана: новые цифры дополнят и заменят старые",
  calendar: (time: string, score: number) => `Сон ${time}, оценка ${score}`,
};

export type Words = typeof RU;

const EN: Words = {
  module: "Sleep",
  open: "Open",
  night: "Night",
  date: "Morning",
  bed: "To bed",
  wake: "Up",
  asleep: "Asleep",
  awake: "Awake",
  awakenings: "Awakenings",
  deep: "Deep",
  rem: "REM",
  light: "Light",
  heart: "Average heart rate",
  heartMin: "Lowest heart rate",
  feeling: "How it felt",
  note: "Note",
  score: "Score",
  levels: { good: "good", fair: "fair", poor: "poor" },
  parts: {
    duration: "length",
    regularity: "regularity",
    deep: "deep sleep",
    continuity: "continuity",
  },
  factors: {
    workout: "after a day with a workout",
    hardWorkout: "after a hard workout",
    lateWorkout: "after a workout from 19:30",
    lateEvent: "after things that ended past 21:00",
    busyDay: "after a day with 6 hours of events or more",
    earlyStart: "before a morning with an event before 09:00",
    weekend: "before a Saturday or Sunday morning",
    lateBed: "when going to bed after 00:30",
  },
  verdicts: {
    shorter: (diff) => `sleep shorter by ${diff}`,
    longer: (diff) => `sleep longer by ${diff}`,
    worse: (diff) => `score lower by ${diff}`,
    better: (diff) => `score higher by ${diff}`,
    laterBed: (diff) => `bed later by ${diff}`,
    earlierBed: (diff) => `bed earlier by ${diff}`,
    same: () => "no noticeable difference",
  },
  outside: { calendar: "calendar", sport: "sport", tasks: "tasks" },
  points: (n) => `${n} of 100`,
  reasons: {
    event: (title, time) => `Tomorrow at ${time}: "${title}"`,
    debt: (average) => `Recent nights fall short of the target, ${average} on average: go earlier`,
    load: "A hard workout today: go to bed earlier",
    busyEvening: (title, until, sleep) =>
      `"${title}" runs until ${until}: going earlier is unlikely, which leaves ${sleep} to sleep`,
    workoutTomorrow: (start) =>
      start === null ? "A workout is planned tomorrow" : `A workout tomorrow at ${start}`,
    easier: "Last night was short: tomorrow's training could be taken easier",
    tasks: (count, time) =>
      `Tasks due by tomorrow: ${count}${time === null ? "" : `, ${time} by the estimates`}`,
  },
  shortStreak:
    "Several short nights in a row. If it goes on for long or the days are hard, it is worth talking to a doctor",
  coincidence: "These are coincidences in your records, not a proven cause",
  bedBy: (bed, wake) => `In bed by ${bed}, up at ${wake}`,
  lastNight: (time, score, level) => `Last night: ${time}, score ${score} (${level})`,
  logHint:
    "Write when you went to bed and got up, or how long you slept: /sleep_log 23:30 7:15 4/5 or /sleep_log 7h 20m yesterday",
  unread: (pieces) => `Not understood: ${pieces}`,
  nothing: "No nights are written down yet",
  draftWaiting: "A draft of the night waits in the card, it is written after Save",
  merged: "This night is already written down: new figures add to and replace the old",
  calendar: (time, score) => `Sleep ${time}, score ${score}`,
};

export const wordsOf = (locale: string): Words => (locale === "en" ? EN : RU);

export const nightName = (date: string, timeZone: string, locale: string): string =>
  describeWhen(date, timeZone, locale);

export const hoursOf = (night: {
  bedTime: string | null;
  wakeTime: string | null;
}): string | null =>
  night.bedTime !== null && night.wakeTime !== null ? `${night.bedTime}-${night.wakeTime}` : null;

export function reasonText(reason: Reason, locale: string): string {
  const words = wordsOf(locale).reasons;
  const time = (minutes: number) => formatMinutes(minutes, locale);
  switch (reason.kind) {
    case "event":
      return words.event(reason.title, reason.time);
    case "debt":
      return words.debt(time(reason.average));
    case "load":
      return words.load;
    case "busyEvening":
      return words.busyEvening(reason.title, reason.until, time(reason.sleep));
    case "workoutTomorrow":
      return words.workoutTomorrow(reason.start);
    case "easier":
      return words.easier;
    case "tasks":
      return words.tasks(reason.count, reason.minutes > 0 ? time(reason.minutes) : null);
    default:
      return reason satisfies never;
  }
}

export const adviceLines = (advice: Tonight, locale: string): string[] => {
  const words = wordsOf(locale);
  return [
    words.bedBy(advice.bedTime, advice.wakeTime),
    ...advice.reasons.map((reason) => reasonText(reason, locale)),
    ...(advice.shortStreak ? [words.shortStreak] : []),
  ];
};

export const nightLine = (night: ScoredNight, locale: string): string =>
  wordsOf(locale).lastNight(
    formatMinutes(night.asleep, locale),
    night.quality.score,
    wordsOf(locale).levels[night.quality.level],
  );

/** what a finding says in one line, with the numbers it stands on */
export function findingText(finding: Finding, locale: string): string {
  const words = wordsOf(locale);
  const time = (minutes: number) => formatMinutes(minutes, locale);
  const { with: yes, without: no, verdict } = finding;
  const diff = (): string => {
    switch (verdict) {
      case "shorter":
      case "longer":
        return time(Math.abs(yes.asleep - no.asleep));
      case "worse":
      case "better":
        return String(Math.abs(yes.score - no.score));
      case "laterBed":
      case "earlierBed":
        return time(Math.abs((yes.bed ?? 0) - (no.bed ?? 0)));
      case "same":
        return "";
      default:
        return verdict satisfies never;
    }
  };
  const side = (found: typeof yes): string =>
    [
      time(found.asleep),
      `${words.score.toLowerCase()} ${found.score}`,
      found.bed === null ? null : `${words.bed.toLowerCase()} ${fromNoon(found.bed)}`,
      `n=${found.nights}`,
    ]
      .filter((item) => item !== null)
      .join(", ");
  return `${words.factors[finding.factor]}: ${words.verdicts[verdict](diff())} (${side(yes)} / ${side(no)})`;
}
