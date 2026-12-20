// OSAGO tariffs of the Bank of Russia directive 7204-U as amended by 7349-U of 04.05.2026
// the tables are copied as printed, a new edition changes this file and territory-data.ts

export const TARIFF_SOURCE = "Указание Банка России № 7204-У в ред. № 7349-У от 04.05.2026";

export const KBM_CLASSES = [
  "М",
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
] as const;
export type KbmClass = (typeof KBM_CLASSES)[number];

export const KBM_VALUE: Record<KbmClass, number> = {
  М: 3.92,
  "0": 2.94,
  "1": 2.25,
  "2": 1.76,
  "3": 1.17,
  "4": 1,
  "5": 0.91,
  "6": 0.83,
  "7": 0.78,
  "8": 0.74,
  "9": 0.68,
  "10": 0.63,
  "11": 0.57,
  "12": 0.52,
  "13": 0.46,
};

type Transitions = readonly [KbmClass, KbmClass, KbmClass, KbmClass, KbmClass];

// the class of the next period by the payouts of this one: none, 1, 2, 3, more than 3
export const KBM_TRANSITIONS: Record<KbmClass, Transitions> = {
  М: ["0", "М", "М", "М", "М"],
  "0": ["1", "М", "М", "М", "М"],
  "1": ["2", "М", "М", "М", "М"],
  "2": ["3", "1", "М", "М", "М"],
  "3": ["4", "1", "М", "М", "М"],
  "4": ["5", "2", "1", "М", "М"],
  "5": ["6", "3", "1", "М", "М"],
  "6": ["7", "4", "2", "М", "М"],
  "7": ["8", "4", "2", "М", "М"],
  "8": ["9", "5", "2", "М", "М"],
  "9": ["10", "5", "2", "1", "М"],
  "10": ["11", "6", "3", "1", "М"],
  "11": ["12", "6", "3", "1", "М"],
  "12": ["13", "6", "3", "1", "М"],
  "13": ["13", "7", "3", "1", "М"],
};

// no history on record, or a policy of a person without a list of drivers
export const DEFAULT_KBM_CLASS: KbmClass = "3";

// bounds of experience in years for the columns of the age and experience table
export const KVS_EXPERIENCE_BOUNDS = [1, 2, 3, 5, 7, 10, 15] as const;

// [the youngest age, the values by experience]; a cell the table leaves empty takes the last one
export const KVS_TABLE: ReadonlyArray<readonly [number, readonly number[]]> = [
  [18, [2.27, 1.92, 1.84, 1.65, 1.62]],
  [22, [1.88, 1.72, 1.71, 1.13, 1.1, 1.09]],
  [25, [1.72, 1.6, 1.54, 1.09, 1.08, 1.07, 1.02]],
  [30, [1.56, 1.5, 1.48, 1.05, 1.04, 1.01, 0.97, 0.95]],
  [35, [1.54, 1.47, 1.46, 1.0, 0.97, 0.95, 0.94, 0.93]],
  [40, [1.5, 1.44, 1.43, 0.96, 0.95, 0.94, 0.93, 0.91]],
  [50, [1.46, 1.4, 1.39, 0.93, 0.92, 0.91, 0.9, 0.86]],
  [60, [1.43, 1.36, 1.35, 0.91, 0.9, 0.89, 0.88, 0.83]],
];

// [power up to and including, the coefficient]
export const KM_TABLE: ReadonlyArray<readonly [number, number]> = [
  [50, 0.6],
  [70, 1],
  [100, 1.1],
  [120, 1.2],
  [150, 1.4],
  [Number.POSITIVE_INFINITY, 1.6],
];

export const KO_LIMITED = 1;
export const KO_UNLIMITED_PERSON = 3.16;

// [months of use up to and including, the coefficient]
export const KS_TABLE: ReadonlyArray<readonly [number, number]> = [
  [3, 0.5],
  [4, 0.6],
  [5, 0.65],
  [6, 0.7],
  [7, 0.8],
  [8, 0.9],
  [9, 0.95],
  [Number.POSITIVE_INFINITY, 1],
];

// base rate of a car of category B of a person, roubles
export const TB_MIN = 1399;
export const TB_MAX = 8665;
