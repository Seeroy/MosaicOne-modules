import { fromNoon, sinceNoon } from "../shared/clock.ts";
import type { ScoredNight } from "./score.ts";
import { mean, median, present, rounded } from "./stats.ts";

export interface Averages {
  nights: number;
  asleep: number;
  score: number;
  /** the usual hours, null when no night names them */
  bedTime: string | null;
  wakeTime: string | null;
  /** how far from the usual hour the owner goes to bed on an average night, in minutes */
  bedSpread: number | null;
  deepShare: number | null;
  heartRate: number | null;
  feeling: number | null;
}

const usual = (times: ReadonlyArray<string | null>): number | null =>
  median(present(times).map(sinceNoon));

export function averagesOf(nights: readonly ScoredNight[]): Averages | null {
  if (nights.length === 0) return null;
  const beds = present(nights.map((night) => night.bedTime)).map(sinceNoon);
  const bed = median(beds);
  const wake = usual(nights.map((night) => night.wakeTime));
  const deep = mean(
    present(
      nights.map((night) => (night.deepMinutes === null ? null : night.deepMinutes / night.asleep)),
    ),
  );
  const feeling = mean(present(nights.map((night) => night.feeling)));
  return {
    nights: nights.length,
    asleep: Math.round(mean(nights.map((night) => night.asleep)) ?? 0),
    score: Math.round(mean(nights.map((night) => night.quality.score)) ?? 0),
    bedTime: bed === null ? null : fromNoon(bed),
    wakeTime: wake === null ? null : fromNoon(wake),
    bedSpread:
      bed === null || beds.length < 3
        ? null
        : rounded(mean(beds.map((value) => Math.abs(value - bed)))),
    deepShare: deep,
    heartRate: rounded(mean(present(nights.map((night) => night.heartRateAvg)))),
    feeling: feeling === null ? null : Math.round(feeling * 10) / 10,
  };
}
