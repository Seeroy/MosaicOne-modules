import type { ScoredNight } from "../domain/score.ts";
import { formatMinutes } from "../shared/duration.ts";
import { wordsOf } from "./words.ts";

/** what the agent is told about a night: figures in words, the score with what it stands on */
export function nightFacts(night: ScoredNight, locale: string) {
  const words = wordsOf(locale);
  const time = (minutes: number | null) =>
    minutes === null ? undefined : formatMinutes(minutes, locale);
  return {
    id: night.id,
    date: night.date,
    bedTime: night.bedTime ?? undefined,
    wakeTime: night.wakeTime ?? undefined,
    asleep: formatMinutes(night.asleep, locale),
    awake: time(night.awakeMinutes),
    awakenings: night.awakenings ?? undefined,
    deep: time(night.deepMinutes),
    rem: time(night.remMinutes),
    light: time(night.lightMinutes),
    heartRateAvg: night.heartRateAvg ?? undefined,
    heartRateMin: night.heartRateMin ?? undefined,
    feeling: night.feeling ?? undefined,
    note: night.note || undefined,
    score: night.quality.score,
    level: words.levels[night.quality.level],
    scoreParts: night.quality.parts.map(
      (part) => `${words.parts[part.key]} ${words.points(part.points)}`,
    ),
    notCounted: night.quality.missing.map((key) => words.parts[key]),
  };
}
