import type { Generated } from "@mosaic/sdk";
import type { ColumnType } from "kysely";
import type { NoticeKind } from "../domain/gym/notices.ts";
import type { MembershipKind } from "../shared/gym/states.ts";
import type { ProgramDay, SetData } from "../shared/input.ts";
import type { ExerciseKind, WorkoutKind, WorkoutStatus } from "../shared/kinds.ts";

/** written as text: the driver would send a JavaScript array as a Postgres one */
type Json<Value> = ColumnType<Value, string, string>;

export interface SportDb {
  exercise: {
    id: Generated<string>;
    user_id: string;
    name: string;
    key: string;
    aliases: Generated<string[]>;
    kind: ExerciseKind;
    created_at: Generated<Date>;
  };
  program: {
    id: Generated<string>;
    user_id: string;
    name: string;
    note: string;
    active: boolean;
    days: Json<ProgramDay[]>;
    created_at: Generated<Date>;
  };
  workout: {
    id: Generated<string>;
    user_id: string;
    date: string;
    start_time: string | null;
    title: string;
    kind: WorkoutKind;
    status: WorkoutStatus;
    minutes: number | null;
    effort: number | null;
    avg_hr: number | null;
    max_hr: number | null;
    note: string;
    program_id: string | null;
    program_day: string | null;
    source: string;
    source_key: string | null;
    created_at: Generated<Date>;
  };
  entry: {
    id: Generated<string>;
    user_id: string;
    workout_id: string;
    exercise_id: string;
    position: number;
    sets: Json<SetData[]>;
    note: string;
  };
  membership: {
    id: Generated<string>;
    user_id: string;
    club: string;
    kind: MembershipKind;
    visits_total: number | null;
    used_before: number;
    starts_on: string;
    ends_on: string | null;
    note: string;
    created_at: Generated<Date>;
  };
  membership_freeze: {
    id: Generated<string>;
    user_id: string;
    membership_id: string;
    from_day: string;
    until_day: string | null;
  };
  visit: {
    id: Generated<string>;
    user_id: string;
    day: string;
    ordinal: number;
    start_time: string | null;
    membership_id: string | null;
    workout_id: string | null;
    owns_workout: boolean;
    note: string;
    created_at: Generated<Date>;
  };
  notice: {
    user_id: string;
    membership_id: string;
    kind: NoticeKind;
    key: string;
    at: string;
    reminder_id: string | null;
    sent: boolean;
  };
}
