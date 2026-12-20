import type { Generated } from "@mosaic/sdk";
import type { ColumnType } from "kysely";
import type { Report } from "../shared/input.ts";
import type {
  Channel,
  Color,
  Device,
  ImageType,
  ItemKind,
  LimitPeriod,
  Match,
  ScreenshotStatus,
  Source,
} from "../shared/kinds.ts";

/** written as text: the driver would send a JavaScript array as a Postgres one */
type Json<Value> = ColumnType<Value, string | null, string | null>;

export interface ScreenTimeDb {
  category: {
    id: Generated<string>;
    user_id: string;
    name: string;
    key: string;
    color: Color;
    position: number;
    created_at: Generated<Date>;
  };
  rule: {
    id: Generated<string>;
    user_id: string;
    pattern: string;
    key: string;
    match: Match;
    category_id: string;
    created_at: Generated<Date>;
  };
  usage_day: {
    user_id: string;
    date: string;
    device: Device;
    total_minutes: number | null;
    source: Source;
    updated_at: Generated<Date>;
  };
  usage: {
    id: Generated<string>;
    user_id: string;
    date: string;
    device: Device;
    kind: ItemKind;
    name: string;
    key: string;
    minutes: number;
  };
  usage_limit: {
    id: Generated<string>;
    user_id: string;
    category_id: string | null;
    period: LimitPeriod;
    minutes: number;
    channel: Channel;
    enabled: boolean;
    created_at: Generated<Date>;
  };
  warning: { limit_id: string; period_start: string; created_at: Generated<Date> };
  screenshot: {
    id: Generated<string>;
    user_id: string;
    status: ScreenshotStatus;
    device: Device | null;
    date: string;
    error: string | null;
    reports: Json<Report[] | null>;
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
