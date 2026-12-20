import type { ColumnType, Generated } from "kysely";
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

// int8 and numeric arrive as text and are written from numbers
type Big = ColumnType<string | null, number | null | undefined, number | null>;
type Numeric = ColumnType<string | null, number | null | undefined, number | null>;
type Stamp = ColumnType<Date, Date | undefined, Date>;
type Maybe<Value> = ColumnType<Value | null, Value | null | undefined, Value | null>;
type Defaulted<Value> = ColumnType<Value, Value | undefined, Value>;

export interface CarTable {
  id: Generated<string>;
  user_id: string;
  name: string;
  make: Maybe<string>;
  model: Maybe<string>;
  year: Maybe<number>;
  color: Maybe<string>;
  plate: Maybe<string>;
  body_type: Maybe<BodyType>;
  engine_cc: Maybe<number>;
  power_hp: Maybe<number>;
  fuel_type: Defaulted<FuelType>;
  tank_liters: Maybe<number>;
  initial_odometer: Defaulted<number>;
  currency: Defaulted<string>;
  is_current: Defaulted<boolean>;
  archived_at: Maybe<Date>;
  sold_on: Maybe<string>;
  sold_odometer: Maybe<number>;
  sold_price: Big;
  archive_note: Maybe<string>;
  created_at: Stamp;
  updated_at: Stamp;
}

export interface EntryTable {
  id: Generated<string>;
  user_id: string;
  car_id: string;
  type: EntryType;
  occurred_at: Date;
  odometer: Maybe<number>;
  cost: Big;
  title: Maybe<string>;
  place: Maybe<string>;
  note: Maybe<string>;
  source: EntrySource;
  volume_ml: Maybe<number>;
  grade: Maybe<string>;
  full_tank: Maybe<boolean>;
  missed_previous: Maybe<boolean>;
  onboard_consumption: Numeric;
  tire_action: Maybe<TireAction>;
  season: Maybe<Season>;
  category: Maybe<ExpenseCategory>;
  policy_id: Maybe<string>;
  created_at: Stamp;
  updated_at: Stamp;
}

export interface CarDb {
  car: CarTable;
  entry: EntryTable;
  entry_item: {
    id: Generated<string>;
    user_id: string;
    entry_id: string;
    kind: ItemKind;
    name: string;
    quantity: ColumnType<string, number, number>;
    unit_price: Big;
    position: number;
  };
  file: {
    id: Generated<string>;
    user_id: string;
    car_id: string;
    entry_id: Maybe<string>;
    policy_id: Maybe<string>;
    role: FileRole;
    artifact_id: string;
    origin: FileOrigin;
    name: string;
    mime: string;
    created_at: Stamp;
  };
  tire_set: {
    id: Generated<string>;
    user_id: string;
    car_id: string;
    brand: Maybe<string>;
    model: Maybe<string>;
    size: Maybe<string>;
    season: Season;
    studded: Maybe<boolean>;
    dot_week: Maybe<number>;
    dot_year: Maybe<number>;
    initial_mileage: Defaulted<number>;
    status: Defaulted<TireStatus>;
    retired_at: Maybe<Date>;
    retired_reason: Maybe<RetireReason>;
    storage: Maybe<string>;
    note: Maybe<string>;
    created_at: Stamp;
    updated_at: Stamp;
  };
  tire_wheel: {
    id: Generated<string>;
    user_id: string;
    set_id: string;
    position: WheelPosition;
    dot_week: Maybe<number>;
    dot_year: Maybe<number>;
    note: Maybe<string>;
  };
  tire_mount: {
    id: Generated<string>;
    user_id: string;
    set_id: string;
    mounted_at: Date;
    mounted_odometer: number;
    removed_at: Maybe<Date>;
    removed_odometer: Maybe<number>;
  };
  policy: {
    id: Generated<string>;
    user_id: string;
    car_id: string;
    kind: PolicyKind;
    insurer: Maybe<string>;
    number: Maybe<string>;
    starts_on: string;
    ends_on: string;
    premium: Big;
    unlimited_drivers: Defaulted<boolean>;
    usage_months: Maybe<number>;
    territory: Maybe<string>;
    kt: Numeric;
    sum_insured: Big;
    franchise: Big;
    note: Maybe<string>;
    notified_days: Maybe<number>;
    created_at: Stamp;
    updated_at: Stamp;
  };
  driver: {
    id: Generated<string>;
    user_id: string;
    name: string;
    birth_date: Maybe<string>;
    license_since: Maybe<string>;
    kbm_class: Maybe<string>;
    kbm_period_year: Maybe<number>;
    is_owner: Defaulted<boolean>;
    created_at: Stamp;
    updated_at: Stamp;
  };
  policy_driver: { user_id: string; policy_id: string; driver_id: string };
  payout: {
    id: Generated<string>;
    user_id: string;
    driver_id: Maybe<string>;
    car_id: Maybe<string>;
    policy_id: Maybe<string>;
    paid_on: string;
    amount: Big;
    at_fault: Defaulted<boolean>;
    note: Maybe<string>;
    created_at: Stamp;
  };
  schedule_item: {
    id: Generated<string>;
    user_id: string;
    car_id: string;
    title: string;
    interval_km: Maybe<number>;
    interval_months: Maybe<number>;
    note: Maybe<string>;
    source: ScheduleSource;
    match_words: Defaulted<string[]>;
    position: number;
    created_at: Stamp;
    updated_at: Stamp;
  };
  reminder: {
    id: Generated<string>;
    user_id: string;
    car_id: string;
    title: string;
    interval_km: Maybe<number>;
    interval_months: Maybe<number>;
    last_done_at: Maybe<Date>;
    last_done_odometer: Maybe<number>;
    active: Defaulted<boolean>;
    schedule_item_id: Maybe<string>;
    notified_at: Maybe<Date>;
    snoozed_until: Maybe<string>;
    hub_reminder_id: Maybe<string>;
    created_at: Stamp;
    updated_at: Stamp;
  };
}
