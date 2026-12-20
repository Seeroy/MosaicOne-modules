import { z } from "zod";
import { KBM_CLASSES } from "../../domain/osago/tariffs.ts";
import {
  ENTRY_SOURCES,
  ENTRY_TYPES,
  EXPENSE_CATEGORIES,
  ITEM_KINDS,
  RETIRE_REASONS,
  SEASONS,
  TIRE_ACTIONS,
  TIRE_STATUSES,
  WHEEL_POSITIONS,
} from "../../shared/kinds.ts";

// what "Undo" needs, as it comes back from the key-value store

const Moment = z.coerce.date();

export const EntrySnapshot = z.object({
  id: z.string(),
  carId: z.string(),
  type: z.enum(ENTRY_TYPES),
  at: Moment,
  odometer: z.number().nullable(),
  cost: z.number().nullable(),
  title: z.string().nullable(),
  place: z.string().nullable(),
  note: z.string().nullable(),
  source: z.enum(ENTRY_SOURCES),
  volumeMl: z.number().nullable(),
  grade: z.string().nullable(),
  fullTank: z.boolean().nullable(),
  missedPrevious: z.boolean().nullable(),
  onboardConsumption: z.number().nullable(),
  tireAction: z.enum(TIRE_ACTIONS).nullable(),
  season: z.enum(SEASONS).nullable(),
  category: z.enum(EXPENSE_CATEGORIES).nullable(),
  items: z.array(
    z.object({
      kind: z.enum(ITEM_KINDS),
      name: z.string(),
      quantity: z.number(),
      unitPrice: z.number().nullable(),
    }),
  ),
});

export const AttachSnapshot = z.object({ fileId: z.string().nullable(), artifactId: z.string() });

export const SelectSnapshot = z.object({ id: z.string(), previous: z.string().nullable() });

export const ArchiveSnapshot = SelectSnapshot.extend({
  before: z.object({
    isCurrent: z.boolean(),
    archivedAt: Moment.nullable(),
    soldOn: z.string().nullable(),
    soldOdometer: z.number().nullable(),
    soldPrice: z.number().nullable(),
    archiveNote: z.string().nullable(),
  }),
});

const TireSet = z.object({
  id: z.string(),
  carId: z.string(),
  brand: z.string().nullable(),
  model: z.string().nullable(),
  size: z.string().nullable(),
  season: z.enum(SEASONS),
  studded: z.boolean().nullable(),
  dotWeek: z.number().nullable(),
  dotYear: z.number().nullable(),
  initialMileage: z.number(),
  status: z.enum(TIRE_STATUSES),
  retiredAt: Moment.nullable(),
  retiredReason: z.enum(RETIRE_REASONS).nullable(),
  storage: z.string().nullable(),
  note: z.string().nullable(),
});

export const SetSnapshot = z.object({
  id: z.string(),
  before: TireSet.nullable(),
  after: z.enum(TIRE_STATUSES),
  closed: z.string().nullable(),
  moved: z.object({ id: z.string(), at: Moment }).nullable(),
});

export const WheelSnapshot = z.object({
  setId: z.string(),
  position: z.enum(WHEEL_POSITIONS),
  before: z
    .object({
      setId: z.string(),
      position: z.enum(WHEEL_POSITIONS),
      dotWeek: z.number().nullable(),
      dotYear: z.number().nullable(),
      note: z.string().nullable(),
    })
    .nullable(),
});

export const ReminderSnapshot = z.object({
  id: z.string(),
  before: z
    .object({
      carId: z.string(),
      title: z.string(),
      intervalKm: z.number().nullable(),
      intervalMonths: z.number().nullable(),
      lastDoneAt: Moment.nullable(),
      lastDoneOdometer: z.number().nullable(),
      active: z.boolean(),
      snoozedUntil: z.string().nullable(),
    })
    .nullable(),
});

export const DriverSnapshot = z.object({
  id: z.string(),
  before: z
    .object({
      name: z.string(),
      birthDate: z.string().nullable(),
      licenseSince: z.string().nullable(),
      kbmClass: z.enum(KBM_CLASSES).nullable(),
      kbmPeriodYear: z.number().nullable(),
      isOwner: z.boolean(),
    })
    .nullable(),
});

export const PayoutSnapshot = z.object({ id: z.string() });

export const ScheduleRemindersSnapshot = z.object({
  carId: z.string(),
  ids: z.array(z.string()),
  titles: z.array(z.string()),
});
