import { z } from "zod";
import {
  BODY_TYPES,
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  ITEM_KINDS,
  RETIRE_REASONS,
  SCHEDULE_SOURCES,
  SEASONS,
  TIRE_ACTIONS,
  WHEEL_POSITIONS,
} from "./kinds.ts";
import {
  MAX_COST,
  MAX_UPLOAD_CHARS,
  MAX_ITEMS,
  MAX_LITERS,
  MAX_MATCH_WORDS,
  MAX_NAME,
  MAX_NOTE,
  MAX_ODOMETER,
  MAX_SCHEDULE_ITEMS,
  MAX_TITLE,
} from "./limits.ts";

export const Id = z.uuid();

export const Day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .describe("A day, YYYY-MM-DD");

export const Moment = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/)
  .describe("Local YYYY-MM-DD or YYYY-MM-DDTHH:mm, leave out for now");

const text = (max: number) => z.string().trim().min(1).max(max);

export const CarRef = text(MAX_NAME).describe(
  "Name or id of the car, leave out for the current one",
);

export const Odometer = z.number().int().min(0).max(MAX_ODOMETER).describe("Odometer, km");
export const Cost = z
  .number()
  .min(0)
  .max(MAX_COST)
  .describe("Total paid, in the currency of the car");
const Title = text(MAX_TITLE);
const Place = text(MAX_TITLE);
const Note = z.string().trim().max(MAX_NOTE);

// a smaller amount would be stored as zero
const LEAST = 0.001;
const Liters = z.number().min(LEAST).max(MAX_LITERS);

const Receipt = z
  .uuid()
  .meta({ format: "attachment" })
  .describe("Attachment id of a photo of the receipt the owner sent in this chat");

/** what every line of the journal may carry */
const base = {
  car: CarRef.optional(),
  date: Moment.meta({ format: "local-date-time" }).optional(),
  odometer: Odometer.optional(),
  cost: Cost.optional(),
  place: Place.optional(),
  note: Note.optional(),
};

const receipts = {
  receiptId: Receipt.optional(),
  receipt2Id: Receipt.optional(),
  receipt3Id: Receipt.optional(),
};

export const FuelFields = z.object({
  ...base,
  ...receipts,
  liters: Liters.optional().describe("Fuel, litres"),
  pricePerLiter: z.number().positive().max(10_000).optional().describe("Price of a litre"),
  grade: text(30).optional().describe("Grade, such as AI-95 or diesel"),
  fullTank: z.boolean().optional().describe("Filled to a full tank, true when left out"),
  missedPrevious: z.boolean().optional().describe("The fill before this one was not recorded"),
  onboardConsumption: z
    .number()
    .positive()
    .max(100)
    .optional()
    .describe("Consumption shown by the car, l/100 km"),
  place: Place.optional().describe("Filling station as on the receipt, the brand matters"),
});
export type FuelFields = z.output<typeof FuelFields>;

export const RepairItem = z.object({
  kind: z.enum(ITEM_KINDS).describe("work, or part for a part or a consumable"),
  name: text(200),
  quantity: z.number().min(LEAST).max(10_000).optional(),
  unitPrice: z.number().min(0).max(MAX_COST).optional().describe("Price of one"),
});
export type RepairItem = z.output<typeof RepairItem>;

export const RepairFields = z.object({
  ...base,
  ...receipts,
  title: Title.optional().describe("Short name, such as Oil and filters"),
  items: z.array(RepairItem).max(MAX_ITEMS).optional().describe("Lines of the work order"),
});
export type RepairFields = z.output<typeof RepairFields>;

export const ExpenseFields = z.object({
  ...base,
  ...receipts,
  category: z.enum(EXPENSE_CATEGORIES),
  title: Title.optional(),
});
export type ExpenseFields = z.output<typeof ExpenseFields>;

export const MileageFields = z.object({
  car: base.car,
  date: base.date,
  odometer: Odometer.optional(),
  note: base.note,
});
export type MileageFields = z.output<typeof MileageFields>;

export const TireWorkFields = z.object({
  ...base,
  ...receipts,
  action: z
    .enum(TIRE_ACTIONS)
    .describe("Work on tyres. A change of one set for another is a swap, not this"),
  season: z.enum(SEASONS).optional(),
  title: Title.optional(),
});
export type TireWorkFields = z.output<typeof TireWorkFields>;

export const tireSetShape = {
  brand: text(40).optional().describe("Maker of the tyres"),
  model: text(60).optional(),
  size: text(30).optional().describe("Size, such as 205/55 R16 94T"),
  season: z.enum(SEASONS).optional(),
  studded: z.boolean().optional(),
  dotWeek: z.number().int().min(1).max(53).optional().describe("Week of manufacture from DOT"),
  dotYear: z.number().int().min(1990).max(2100).optional().describe("Year of manufacture from DOT"),
  initialMileage: z
    .number()
    .int()
    .min(0)
    .max(500_000)
    .optional()
    .describe("Distance on the tyres before the journal, km"),
  storage: text(120).optional().describe("Where the set is kept"),
  note: z.string().trim().max(300).optional(),
};

export const TireSwapFields = z.object({
  car: base.car,
  date: base.date,
  odometer: Odometer.optional(),
  cost: base.cost,
  place: base.place,
  setId: text(60)
    .optional()
    .describe("Id of the set from car.tires that was put on; leave out for a new set"),
  brand: tireSetShape.brand,
  model: tireSetShape.model,
  size: tireSetShape.size,
  season: tireSetShape.season,
  studded: tireSetShape.studded,
  dotWeek: tireSetShape.dotWeek,
  dotYear: tireSetShape.dotYear,
  initialMileage: tireSetShape.initialMileage,
});
export type TireSwapFields = z.output<typeof TireSwapFields>;

export const CarFields = z.object({
  car: text(MAX_NAME)
    .optional()
    .describe("Name or id of an existing car to change, leave out to add a car"),
  name: text(MAX_NAME).optional().describe("What the owner calls it, make and model by default"),
  make: text(40).optional(),
  model: text(60).optional(),
  year: z.number().int().min(1900).max(2100).optional(),
  color: text(40).optional(),
  plate: text(15).optional().describe("Number plate"),
  bodyType: z.enum(BODY_TYPES).optional(),
  engineVolume: z.number().min(LEAST).max(20).optional().describe("Engine volume, litres"),
  powerHp: z.number().int().positive().max(2000).optional().describe("Power, hp, used by OSAGO"),
  fuelType: z.enum(FUEL_TYPES).optional(),
  tankLiters: z.number().int().positive().max(500).optional().describe("Tank, litres"),
  odometer: Odometer.optional().describe("Odometer when the car was added, km"),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .optional(),
});
export type CarFields = z.output<typeof CarFields>;

const clearable = <Schema extends z.ZodType>(schema: z.ZodOptional<Schema>) =>
  schema.unwrap().nullable().optional();

/** the form of a car: besides changing a field it may empty it */
export const CarChange = CarFields.extend({
  make: clearable(CarFields.shape.make),
  model: clearable(CarFields.shape.model),
  year: clearable(CarFields.shape.year),
  color: clearable(CarFields.shape.color),
  plate: clearable(CarFields.shape.plate),
  bodyType: clearable(CarFields.shape.bodyType),
  engineVolume: clearable(CarFields.shape.engineVolume),
  powerHp: clearable(CarFields.shape.powerHp),
  tankLiters: clearable(CarFields.shape.tankLiters),
});
export type CarChange = z.output<typeof CarChange>;

export const ScheduleLine = z.object({
  title: Title.describe("What to do, such as Engine oil and filter"),
  intervalKm: z.number().int().positive().max(1_000_000).optional(),
  intervalMonths: z.number().int().positive().max(240).optional(),
  note: z.string().trim().max(300).optional(),
  matchWords: z
    .array(text(60))
    .max(MAX_MATCH_WORDS)
    .optional()
    .describe("Other words a work order may call this by, such as a part number or a synonym"),
});

export const ScheduleFields = z.object({
  car: base.car,
  items: z
    .array(ScheduleLine)
    .min(1)
    .max(MAX_SCHEDULE_ITEMS)
    .describe("The WHOLE maintenance schedule of the car, it replaces the one there is"),
  source: z.enum(SCHEDULE_SOURCES).optional(),
});
export type ScheduleFields = z.output<typeof ScheduleFields>;

/** the form of the schedule may also empty it */
export const ScheduleBody = ScheduleFields.extend({
  items: z.array(ScheduleLine).max(MAX_SCHEDULE_ITEMS),
});

export const ChangeInput = z.object({
  id: Id.describe("Id of the record from car.records"),
  date: base.date,
  odometer: Odometer.nullable().optional(),
  cost: Cost.nullable().optional(),
  title: Title.nullable().optional(),
  place: Place.nullable().optional(),
  note: Note.nullable().optional(),
  liters: Liters.optional(),
  grade: text(30).nullable().optional(),
  fullTank: z.boolean().optional(),
  missedPrevious: z.boolean().optional(),
  onboardConsumption: z.number().positive().max(100).nullable().optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  action: z.enum(TIRE_ACTIONS).optional(),
  season: z.enum(SEASONS).nullable().optional(),
  items: z.array(RepairItem).max(MAX_ITEMS).optional().describe("All lines, they replace the old"),
});
export type ChangeInput = z.output<typeof ChangeInput>;

export const AttachInput = z.object({
  id: Id.describe("Id of the record"),
  attachmentId: Id.describe("Attachment id of a file the owner sent in this chat"),
});

export const AttachPolicyInput = z.object({
  id: Id.describe("Id of the policy from car.insurance"),
  attachmentId: Id.describe("Attachment id of a file the owner sent in this chat"),
});

export const RecordIdInput = z.object({ id: Id });

export const CarIdInput = z.object({ car: CarRef });

export const ArchiveInput = z.object({
  car: CarRef,
  soldOn: Day.optional().describe("Day of the sale, leave out when the car was not sold"),
  soldOdometer: Odometer.optional(),
  soldPrice: Cost.optional().describe("What it was sold for"),
  note: z.string().trim().max(300).optional(),
});
export type ArchiveInput = z.output<typeof ArchiveInput>;

export const TireSetInput = z.object({
  id: Id.optional().describe("Id of the set to change, leave out to add one"),
  car: CarRef.optional(),
  ...tireSetShape,
  brand: tireSetShape.brand.unwrap().nullable().optional(),
  model: tireSetShape.model.unwrap().nullable().optional(),
  size: tireSetShape.size.unwrap().nullable().optional(),
  dotWeek: tireSetShape.dotWeek.unwrap().nullable().optional(),
  dotYear: tireSetShape.dotYear.unwrap().nullable().optional(),
  storage: tireSetShape.storage.unwrap().nullable().optional(),
  note: tireSetShape.note.unwrap().nullable().optional(),
  mountedOn: Day.optional().describe("With id: the day the set that is on the car was put on"),
  retire: z.enum(RETIRE_REASONS).optional().describe("With id: the set will not be put on again"),
  restore: z.boolean().optional().describe("With id: brings a retired set back to storage"),
});
export type TireSetInput = z.output<typeof TireSetInput>;

export const WheelInput = z.object({
  setId: Id,
  position: z.enum(WHEEL_POSITIONS),
  dotWeek: tireSetShape.dotWeek.unwrap().nullable().optional(),
  dotYear: tireSetShape.dotYear.unwrap().nullable().optional(),
  note: z.string().trim().max(300).nullable().optional().describe("What is with the wheel"),
});
export type WheelInput = z.output<typeof WheelInput>;

export const ReminderInput = z.object({
  id: Id.optional().describe("Id of the reminder to change, leave out to add one"),
  car: CarRef.optional(),
  title: Title.optional().describe("What to remind of"),
  intervalKm: z.number().int().positive().max(1_000_000).nullable().optional(),
  intervalMonths: z.number().int().positive().max(240).nullable().optional(),
  lastDoneOn: Day.optional().describe("Day it was done last"),
  lastDoneOdometer: Odometer.optional().describe("Odometer when it was done last"),
  active: z.boolean().optional(),
});
export type ReminderInput = z.output<typeof ReminderInput>;

export const ReminderDoneInput = z.object({
  id: Id,
  date: Day.optional(),
  odometer: Odometer.optional(),
});
export type ReminderDoneInput = z.output<typeof ReminderDoneInput>;

/** how long a reminder may stay quiet */
export const SNOOZE_DAYS = [7, 14, 30] as const;

export const ReminderSnoozeInput = z.object({
  id: Id,
  days: z
    .union(SNOOZE_DAYS.map((days) => z.literal(days)))
    .describe("Days to stay quiet: 7, 14 or 30"),
});
export type ReminderSnoozeInput = z.output<typeof ReminderSnoozeInput>;

/** a record as a form of the screens sends it */
export const RecordBody = z.discriminatedUnion("type", [
  FuelFields.extend({ type: z.literal("fuel") }),
  RepairFields.extend({ type: z.literal("repair") }),
  ExpenseFields.extend({ type: z.literal("expense") }),
  MileageFields.extend({ type: z.literal("mileage") }),
  TireWorkFields.extend({ type: z.literal("tires") }),
]);
export type RecordBody = z.output<typeof RecordBody>;

export const CheckBody = z.object({ record: RecordBody, id: Id.optional() });

const Upload = z.object({
  name: z.string().trim().min(1).max(300),
  mime: z.string().max(100),
  /** base64 */
  data: z.string().min(1).max(MAX_UPLOAD_CHARS),
});

export const RecordFileBody = Upload.extend({ id: Id });
export const PolicyFileBody = Upload.extend({ id: Id });
export const PhotoBody = Upload.extend({ car: Id });
export const FileIdBody = z.object({ fileId: Id });
