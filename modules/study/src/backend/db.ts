import type { Generated } from "@mosaic/sdk";
import type { ColumnType } from "kysely";
import type { KeptRule, MirrorKind } from "../domain/mirror.ts";
import type { DueMode, FileRole, LabStatus, LessonKind } from "../shared/states.ts";

export interface StudyDb {
  subject: {
    id: Generated<string>;
    user_id: string;
    name: string;
    key: string;
    teacher: Generated<string>;
    aliases: Generated<string[]>;
    archived: Generated<boolean>;
    created_at: Generated<Date>;
  };
  subject_link: { user_id: string; source: string; key: string; subject_id: string };
  source: { user_id: string; id: string; label: string; synced_at: Generated<Date> };
  lesson: {
    id: Generated<string>;
    user_id: string;
    subject_id: string;
    source: string;
    date: string;
    start_time: string | null;
    end_time: string | null;
    kind: LessonKind | null;
    created_at: Generated<Date>;
  };
  preference: { user_id: string; calendar_id: string | null };
  lab: {
    id: Generated<string>;
    user_id: string;
    subject_id: string;
    title: string;
    status: Generated<LabStatus>;
    previous_status: LabStatus | null;
    due_on: string | null;
    note: Generated<string>;
    submitted_on: string | null;
    created_at: Generated<Date>;
  };
  homework: {
    id: Generated<string>;
    user_id: string;
    subject_id: string;
    text: string;
    mode: DueMode;
    due_on: string | null;
    after_on: string | null;
    lesson_kind: LessonKind | null;
    done_at: Date | null;
    done_due: string | null;
    created_at: Generated<Date>;
  };
  attachment: {
    id: Generated<string>;
    user_id: string;
    subject_id: string;
    lab_id: string | null;
    homework_id: string | null;
    role: FileRole;
    artifact_id: string;
    name: string;
    created_at: Generated<Date>;
  };
  upload: {
    id: Generated<string>;
    user_id: string;
    subject_id: string;
    lab_id: string | null;
    homework_id: string | null;
    role: FileRole;
    name: string;
    mime: string;
    bytes: number;
    chunks: number;
    created_at: Generated<Date>;
  };
  task_mirror: {
    user_id: string;
    item_id: string;
    kind: MirrorKind;
    task_id: string | null;
    title: string;
    due_on: string | null;
    done: boolean;
    /** written as JSON text, read back as the object */
    kept_rule: ColumnType<KeptRule | null, string | null, string | null>;
  };
  upload_chunk: { upload_id: string; n: number; data: Uint8Array };
}
