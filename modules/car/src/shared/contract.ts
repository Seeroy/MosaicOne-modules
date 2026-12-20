import { z } from "zod";
import { ERROR_CODES } from "./errors.ts";
import {
  BODY_TYPES,
  CONSUMPTION_MODES,
  ENTRY_SOURCES,
  ENTRY_TYPES,
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  ITEM_KINDS,
  RETIRE_REASONS,
  SCHEDULE_SOURCES,
  SEASONS,
  TIRE_ACTIONS,
  TIRE_STATUSES,
  WHEEL_POSITIONS,
} from "./kinds.ts";

// what the routes answer with; money is in whole units of the currency, litres are litres

export const FileView = z.object({
  id: z.string(),
  name: z.string(),
  mime: z.string(),
  path: z.string(),
});
export type FileView = z.output<typeof FileView>;

export const CarView = z.object({
  id: z.string(),
  name: z.string(),
  make: z.string().nullable(),
  model: z.string().nullable(),
  year: z.number().nullable(),
  color: z.string().nullable(),
  plate: z.string().nullable(),
  bodyType: z.enum(BODY_TYPES).nullable(),
  engineVolume: z.number().nullable(),
  powerHp: z.number().nullable(),
  fuelType: z.enum(FUEL_TYPES),
  tankLiters: z.number().nullable(),
  initialOdometer: z.number(),
  currency: z.string(),
  isCurrent: z.boolean(),
  archived: z.boolean(),
  soldOn: z.string().nullable(),
  soldOdometer: z.number().nullable(),
  soldPrice: z.number().nullable(),
  archiveNote: z.string().nullable(),
  odometer: z.number().nullable(),
  photo: z.string().nullable(),
});
export type CarView = z.output<typeof CarView>;

export const ItemView = z.object({
  kind: z.enum(ITEM_KINDS),
  name: z.string(),
  quantity: z.number(),
  unitPrice: z.number().nullable(),
});
export type ItemView = z.output<typeof ItemView>;

export const EntryView = z.object({
  id: z.string(),
  carId: z.string(),
  type: z.enum(ENTRY_TYPES),
  /** on the owner's wall clock, YYYY-MM-DDTHH:mm */
  date: z.string(),
  odometer: z.number().nullable(),
  cost: z.number().nullable(),
  title: z.string().nullable(),
  place: z.string().nullable(),
  note: z.string().nullable(),
  source: z.enum(ENTRY_SOURCES),
  liters: z.number().nullable(),
  pricePerLiter: z.number().nullable(),
  grade: z.string().nullable(),
  fullTank: z.boolean().nullable(),
  missedPrevious: z.boolean().nullable(),
  onboardConsumption: z.number().nullable(),
  action: z.enum(TIRE_ACTIONS).nullable(),
  season: z.enum(SEASONS).nullable(),
  category: z.enum(EXPENSE_CATEGORIES).nullable(),
  items: z.array(ItemView),
});
export type EntryView = z.output<typeof EntryView>;

export const EntryDetail = z.object({
  entry: EntryView,
  currency: z.string(),
  files: z.array(FileView),
});
export type EntryDetail = z.output<typeof EntryDetail>;

export const RecordList = z.object({
  car: CarView.nullable(),
  entries: z.array(EntryView),
  total: z.number(),
  cost: z.number(),
  /** every month of the filtered journal, newest first, whether its records are shown yet or not */
  months: z.array(z.object({ key: z.string(), cost: z.number() })),
  /** litres per 100 km measured up to a fill, by the id of the record */
  consumption: z.record(z.string(), z.number()),
});
export type RecordList = z.output<typeof RecordList>;

export const SummaryView = z.object({
  odometer: z.number().nullable(),
  count: z.number(),
  monthCost: z.number(),
  consumption: z.number().nullable(),
  consumptionMode: z.enum(CONSUMPTION_MODES),
  kmPerDay: z.number().nullable(),
  costPerDay: z.number().nullable(),
  fuel: z
    .object({
      liters: z.number(),
      tankLiters: z.number(),
      remainingKm: z.number(),
      days: z.number().nullable(),
      share: z.number(),
    })
    .nullable(),
});
export type SummaryView = z.output<typeof SummaryView>;

export const ReminderView = z.object({
  id: z.string(),
  title: z.string(),
  intervalKm: z.number().nullable(),
  intervalMonths: z.number().nullable(),
  lastDoneOn: z.string().nullable(),
  lastDoneOdometer: z.number().nullable(),
  active: z.boolean(),
  state: z.enum(["ok", "soon", "overdue"]),
  kmLeft: z.number().nullable(),
  daysLeft: z.number().nullable(),
  progress: z.number(),
  /** the day it is due by months, and the odometer it is due at */
  dueOn: z.string().nullable(),
  dueOdometer: z.number().nullable(),
  /** the day the odometer gets there at the present pace */
  expectedOn: z.string().nullable(),
  /** the day a snoozed reminder speaks again, null when it is not snoozed */
  snoozedUntil: z.string().nullable(),
});
export type ReminderView = z.output<typeof ReminderView>;

export const ScheduleView = z.object({
  title: z.string(),
  intervalKm: z.number().nullable(),
  intervalMonths: z.number().nullable(),
  note: z.string().nullable(),
  source: z.enum(SCHEDULE_SOURCES),
  matchWords: z.array(z.string()),
  /** the last record of the journal that did the job */
  lastDoneOn: z.string().nullable(),
  lastDoneOdometer: z.number().nullable(),
  /** a reminder of this name is there */
  reminded: z.boolean(),
});
export type ScheduleView = z.output<typeof ScheduleView>;

export const GarageData = z.object({ cars: z.array(CarView) });
export type GarageData = z.output<typeof GarageData>;

export const CarData = z.object({
  car: CarView,
  summary: SummaryView,
  reminders: z.array(ReminderView),
  schedule: z.array(ScheduleView),
});
export type CarData = z.output<typeof CarData>;

export const WheelView = z.object({
  position: z.enum(WHEEL_POSITIONS),
  dotWeek: z.number().nullable(),
  dotYear: z.number().nullable(),
  note: z.string().nullable(),
});

export const TireSetView = z.object({
  id: z.string(),
  title: z.string(),
  brand: z.string().nullable(),
  model: z.string().nullable(),
  size: z.string().nullable(),
  season: z.enum(SEASONS),
  studded: z.boolean().nullable(),
  dotWeek: z.number().nullable(),
  dotYear: z.number().nullable(),
  initialMileage: z.number(),
  status: z.enum(TIRE_STATUSES),
  retiredReason: z.enum(RETIRE_REASONS).nullable(),
  storage: z.string().nullable(),
  note: z.string().nullable(),
  mileage: z.number(),
  seasonMileage: z.number().nullable(),
  /** the day the set that is on the car was put on */
  mountedOn: z.string().nullable(),
  condition: z.object({ percent: z.number(), level: z.enum(["good", "fair", "poor"]) }),
  warnings: z.array(z.object({ level: z.enum(["warn", "danger"]), text: z.string() })),
  wheels: z.array(WheelView),
});
export type TireSetView = z.output<typeof TireSetView>;

export const TiresData = z.object({ car: CarView.nullable(), sets: z.array(TireSetView) });
export type TiresData = z.output<typeof TiresData>;

export const CheckData = z.object({
  duplicate: z.object({ id: z.string(), date: z.string() }).nullable(),
  warnings: z.array(z.string()),
});
export type CheckData = z.output<typeof CheckData>;

export const Saved = z.object({ id: z.string() });

export const ErrorBody = z.object({ code: z.enum(ERROR_CODES) });
