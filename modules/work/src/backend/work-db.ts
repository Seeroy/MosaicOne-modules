import type { Generated } from "@mosaic/sdk";

export type EntrySource = "timer" | "manual" | "focus";

export interface WorkDb {
  project: {
    id: Generated<string>;
    user_id: string;
    name: string;
    archived: Generated<boolean>;
    created_at: Generated<Date>;
  };
  entry: {
    id: Generated<string>;
    user_id: string;
    project_id: string | null;
    note: Generated<string>;
    tags: Generated<string[]>;
    started_at: Date;
    ended_at: Date | null;
    source: EntrySource;
    source_ref: string | null;
    created_at: Generated<Date>;
  };
}
