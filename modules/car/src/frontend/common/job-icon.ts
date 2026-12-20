import {
  ArrowsClockwise,
  BatteryCharging,
  CircleHalf,
  Disc,
  Drop,
  Funnel,
  Gear,
  type Icon,
  Lightning,
  Thermometer,
  Tire,
  Wind,
  Wrench,
} from "@phosphor-icons/react";

// the first that fits wins, so the narrow words come before oil and filter
const JOBS: ReadonlyArray<[RegExp, Icon]> = [
  [/короб|трансм|акпп|мкпп|gear|transmission/i, Gear],
  [/тормозн\S* жидк|brake fluid/i, Disc],
  [/колод|pad/i, CircleHalf],
  [/свеч|spark/i, Lightning],
  [/антифриз|охлажд|coolant/i, Thermometer],
  [/салон|cabin/i, Wind],
  [/фильтр|filter/i, Funnel],
  [/масл|oil/i, Drop],
  [/шин|резин|колес|tyre|tire/i, Tire],
  [/аккум|акб|batter/i, BatteryCharging],
  [/рем[еня]|грм|belt/i, ArrowsClockwise],
];

export const jobIcon = (title: string): Icon =>
  JOBS.find(([words]) => words.test(title))?.[1] ?? Wrench;
