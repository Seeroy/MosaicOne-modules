import type {
  BodyType,
  EntrySource,
  EntryType,
  ExpenseCategory,
  FileOrigin,
  FileRole,
  FuelType,
  ItemKind,
  PolicyKind,
  RetireReason,
  ScheduleSource,
  Season,
  TireAction,
  TireStatus,
  WheelPosition,
} from "../shared/kinds.ts";
import type { KbmClass } from "../domain/osago/tariffs.ts";

// money is in minor units of the currency of the car

export interface CarFacts {
  name: string;
  make: string | null;
  model: string | null;
  year: number | null;
  color: string | null;
  plate: string | null;
  bodyType: BodyType | null;
  engineCc: number | null;
  powerHp: number | null;
  fuelType: FuelType;
  tankLiters: number | null;
  initialOdometer: number;
  currency: string;
}

export interface CarState {
  isCurrent: boolean;
  archivedAt: Date | null;
  soldOn: string | null;
  soldOdometer: number | null;
  soldPrice: number | null;
  archiveNote: string | null;
}

export interface Car extends CarFacts, CarState {
  id: string;
  createdAt: Date;
}

export interface Item {
  kind: ItemKind;
  name: string;
  quantity: number;
  unitPrice: number | null;
}

export interface EntryFields {
  carId: string;
  type: EntryType;
  at: Date;
  odometer: number | null;
  cost: number | null;
  title: string | null;
  place: string | null;
  note: string | null;
  source: EntrySource;
  volumeMl: number | null;
  grade: string | null;
  fullTank: boolean | null;
  missedPrevious: boolean | null;
  onboardConsumption: number | null;
  tireAction: TireAction | null;
  season: Season | null;
  category: ExpenseCategory | null;
}

export interface Entry extends EntryFields {
  id: string;
  items: Item[];
}

export interface StoredFile {
  id: string;
  carId: string;
  entryId: string | null;
  policyId: string | null;
  role: FileRole;
  artifactId: string;
  origin: FileOrigin;
  name: string;
  mime: string;
}

export interface TireSetFields {
  carId: string;
  brand: string | null;
  model: string | null;
  size: string | null;
  season: Season;
  studded: boolean | null;
  dotWeek: number | null;
  dotYear: number | null;
  initialMileage: number;
  status: TireStatus;
  retiredAt: Date | null;
  retiredReason: RetireReason | null;
  storage: string | null;
  note: string | null;
}

export interface TireSet extends TireSetFields {
  id: string;
}

export interface Wheel {
  setId: string;
  position: WheelPosition;
  dotWeek: number | null;
  dotYear: number | null;
  note: string | null;
}

export interface MountRow {
  id: string;
  setId: string;
  mountedAt: Date;
  mountedOdometer: number;
  removedAt: Date | null;
  removedOdometer: number | null;
}

export interface ReminderFields {
  carId: string;
  title: string;
  intervalKm: number | null;
  intervalMonths: number | null;
  lastDoneAt: Date | null;
  lastDoneOdometer: number | null;
  active: boolean;
  /** the day it speaks again, after it the snooze is over */
  snoozedUntil: string | null;
}

export interface Reminder extends ReminderFields {
  id: string;
  createdAt: Date;
  /** when the owner was told it is overdue, empty until it is done again */
  notifiedAt: Date | null;
}

export interface ScheduleRow {
  title: string;
  intervalKm: number | null;
  intervalMonths: number | null;
  note: string | null;
  source: ScheduleSource;
  matchWords: string[];
}

export interface StoredScheduleRow extends ScheduleRow {
  id: string;
  position: number;
}

export interface PolicyFields {
  carId: string;
  kind: PolicyKind;
  insurer: string | null;
  number: string | null;
  startsOn: string;
  endsOn: string;
  premium: number | null;
  unlimitedDrivers: boolean;
  usageMonths: number | null;
  territory: string | null;
  kt: number | null;
  sumInsured: number | null;
  franchise: number | null;
  note: string | null;
}

export interface Policy extends PolicyFields {
  id: string;
  driverIds: string[];
}

export interface DriverFields {
  name: string;
  birthDate: string | null;
  licenseSince: string | null;
  kbmClass: KbmClass | null;
  kbmPeriodYear: number | null;
  isOwner: boolean;
}

export interface Driver extends DriverFields {
  id: string;
}

export interface PayoutFields {
  driverId: string | null;
  carId: string | null;
  policyId: string | null;
  paidOn: string;
  amount: number | null;
  atFault: boolean;
  note: string | null;
}

export interface Payout extends PayoutFields {
  id: string;
}
