import { z } from "zod";
import { KBM_CLASSES } from "../domain/osago/tariffs.ts";
import { FileView } from "./contract.ts";
import { POLICY_KINDS, POLICY_STATES } from "./kinds.ts";

export const PolicyView = z.object({
  id: z.string(),
  kind: z.enum(POLICY_KINDS),
  insurer: z.string().nullable(),
  number: z.string().nullable(),
  startsOn: z.string(),
  endsOn: z.string(),
  state: z.enum(POLICY_STATES),
  daysLeft: z.number(),
  /** how much of the cover has passed, 0..1 */
  passed: z.number(),
  premium: z.number().nullable(),
  sumInsured: z.number().nullable(),
  franchise: z.number().nullable(),
  unlimitedDrivers: z.boolean(),
  usageMonths: z.number().nullable(),
  territory: z.string().nullable(),
  kt: z.number().nullable(),
  note: z.string().nullable(),
  drivers: z.array(z.string()),
  /** the paper of the policy, a photo or a PDF */
  files: z.array(FileView),
});
export type PolicyView = z.output<typeof PolicyView>;

const Kbm = z.object({ class: z.enum(KBM_CLASSES), value: z.number() });

export const DriverView = z.object({
  id: z.string(),
  name: z.string(),
  birthDate: z.string().nullable(),
  licenseSince: z.string().nullable(),
  isOwner: z.boolean(),
  experienceYears: z.number().nullable(),
  /** payouts the driver caused */
  claims: z.number(),
  kbm: Kbm,
  next: Kbm.extend({ startsOn: z.string() }),
  /** nobody named the class, the third is assumed */
  assumed: z.boolean(),
});
export type DriverView = z.output<typeof DriverView>;

export const PayoutView = z.object({
  id: z.string(),
  driver: z.string().nullable(),
  date: z.string(),
  amount: z.number().nullable(),
  atFault: z.boolean(),
  note: z.string().nullable(),
});
export type PayoutView = z.output<typeof PayoutView>;

export const EstimateView = z.object({
  startsOn: z.string(),
  /** with the base rate restored from what was paid, null when it cannot be */
  expected: z.number().nullable(),
  min: z.number().nullable(),
  max: z.number().nullable(),
  /** expected against the last premium */
  difference: z.number().nullable(),
  /** what is not known and would make the figure better */
  missing: z.array(z.string()),
  source: z.string(),
});
export type EstimateView = z.output<typeof EstimateView>;

export const InsuranceData = z.object({
  car: z.object({ id: z.string(), name: z.string(), currency: z.string() }).nullable(),
  osago: PolicyView.nullable(),
  kasko: PolicyView.nullable(),
  other: z.array(PolicyView),
  drivers: z.array(DriverView),
  payouts: z.array(PayoutView),
  estimate: EstimateView.nullable(),
});
export type InsuranceData = z.output<typeof InsuranceData>;
