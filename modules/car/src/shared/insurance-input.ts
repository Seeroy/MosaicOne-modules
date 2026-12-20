import { z } from "zod";
import { KBM_CLASSES } from "../domain/osago/tariffs.ts";
import { CarRef, Cost, Day, Id } from "./input.ts";
import { POLICY_KINDS } from "./kinds.ts";
import { MAX_DRIVERS, MAX_NAME, MAX_TITLE } from "./limits.ts";

const text = (max: number) => z.string().trim().min(1).max(max);
const Note = z.string().trim().max(500);
const Money = Cost.nullable().optional();

const driverShape = {
  name: text(MAX_NAME).describe("Name of the driver as the owner calls them"),
  birthDate: Day.nullable().optional(),
  licenseSince: Day.nullable().optional().describe("Day the first licence was given"),
  kbmClass: z.enum(KBM_CLASSES).optional().describe("Bonus-malus class today, when known"),
  kbm: z
    .number()
    .min(0.4)
    .max(4)
    .optional()
    .describe("Bonus-malus coefficient today, when the class is not known"),
  isOwner: z.boolean().optional(),
};

export const PolicyDriver = z.object(driverShape);
export type PolicyDriver = z.output<typeof PolicyDriver>;

export const PolicyFields = z.object({
  id: Id.optional().describe("Id of the policy to change, leave out to add one"),
  car: CarRef.optional(),
  kind: z.enum(POLICY_KINDS),
  insurer: text(80).nullable().optional(),
  number: text(40).nullable().optional(),
  startsOn: Day.optional(),
  endsOn: Day.optional().describe("Last day of the cover, a year after the start when left out"),
  premium: Money.describe("What was paid for it, recorded as a spending of the car"),
  unlimitedDrivers: z.boolean().optional(),
  drivers: z.array(PolicyDriver).max(MAX_DRIVERS).optional().describe("All drivers of the policy"),
  usageMonths: z.number().int().min(3).max(12).nullable().optional(),
  territory: text(MAX_TITLE)
    .nullable()
    .optional()
    .describe("Town or region of registration of the owner, gives the territory coefficient"),
  kt: z.number().min(0.4).max(3).nullable().optional().describe("Territory coefficient"),
  sumInsured: Money,
  franchise: Money,
  note: Note.nullable().optional(),
});
export type PolicyFields = z.output<typeof PolicyFields>;

export const DriverInput = z.object({
  id: Id.optional().describe("Id of the driver to change, leave out to add one or match by name"),
  ...driverShape,
  name: driverShape.name.optional(),
});
export type DriverInput = z.output<typeof DriverInput>;

export const PayoutInput = z.object({
  driver: text(MAX_NAME).describe("Name or id of the driver"),
  car: CarRef.optional(),
  date: Day,
  amount: Cost.optional(),
  atFault: z.boolean().optional().describe("Caused by this driver, true when left out"),
  note: z.string().trim().max(300).optional(),
});
export type PayoutInput = z.output<typeof PayoutInput>;

export const IdInput = z.object({ id: Id });
