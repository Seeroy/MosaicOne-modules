import type { Generated } from "@mosaic/sdk";
import type { ColumnType } from "kysely";
import type { NightFields } from "../shared/input.ts";
import type { ImageType, ScreenshotStatus, Source } from "../shared/kinds.ts";

/** written as text: the driver would send a JavaScript array as a Postgres one */
type Json<Value> = ColumnType<Value, string | null, string | null>;

export interface SleepDb {
  night: {
    id: Generated<string>;
    user_id: string;
    date: string;
    bed_time: string | null;
    wake_time: string | null;
    asleep_minutes: number | null;
    awake_minutes: number | null;
    awakenings: number | null;
    deep_minutes: number | null;
    rem_minutes: number | null;
    light_minutes: number | null;
    heart_rate_avg: number | null;
    heart_rate_min: number | null;
    feeling: number | null;
    note: string;
    source: Source;
    created_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  screenshot: {
    id: Generated<string>;
    user_id: string;
    status: ScreenshotStatus;
    date: string;
    error: string | null;
    nights: Json<NightFields[] | null>;
    created_at: Generated<Date>;
    updated_at: Generated<Date>;
  };
  screenshot_image: {
    screenshot_id: string;
    position: number;
    mime: ImageType;
    data: Uint8Array;
  };
}
