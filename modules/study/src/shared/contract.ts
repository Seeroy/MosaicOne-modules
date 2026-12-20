import { z } from "zod";
import { ERROR_CODES } from "./errors.ts";
import { MAX_FILE_BYTES, MAX_FILE_NAME, CHUNK_BYTES } from "./limits.ts";
import { DUE_MODES, FILE_ROLES, LAB_STATUSES, LESSON_KINDS } from "./states.ts";

/** What the screens send to the routes of the module and what they get back */

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Time = z.string().regex(/^\d{2}:\d{2}$/);

export const FileViewSchema = z.object({
  id: z.uuid(),
  artifactId: z.uuid(),
  name: z.string(),
  role: z.enum(FILE_ROLES),
});
export type FileView = z.output<typeof FileViewSchema>;

export const LabViewSchema = z.object({
  type: z.literal("lab"),
  id: z.uuid(),
  subjectId: z.uuid(),
  subject: z.string(),
  title: z.string(),
  status: z.enum(LAB_STATUSES),
  dueOn: Day.nullable(),
  note: z.string(),
  submittedOn: Day.nullable(),
  debt: z.boolean(),
  files: z.array(FileViewSchema),
});
export type LabView = z.output<typeof LabViewSchema>;

export const DueViewSchema = z.object({
  date: Day,
  time: Time.nullable(),
  lessonKind: z.enum(LESSON_KINDS).nullable(),
});

export const HomeworkViewSchema = z.object({
  type: z.literal("homework"),
  id: z.uuid(),
  subjectId: z.uuid(),
  subject: z.string(),
  text: z.string(),
  mode: z.enum(DUE_MODES),
  dueOn: Day.nullable(),
  after: Day.nullable(),
  lessonKind: z.enum(LESSON_KINDS).nullable(),
  /** null while no lesson or date is known */
  due: DueViewSchema.nullable(),
  done: z.boolean(),
  debt: z.boolean(),
  files: z.array(FileViewSchema),
});
export type HomeworkView = z.output<typeof HomeworkViewSchema>;

export const TaskViewSchema = z.discriminatedUnion("type", [HomeworkViewSchema, LabViewSchema]);
export type TaskView = z.output<typeof TaskViewSchema>;

export const SubjectNameSchema = z.object({ id: z.uuid(), name: z.string() });
export type SubjectName = z.output<typeof SubjectNameSchema>;

export const LessonViewSchema = z.object({
  /** null for a lesson of the calendar */
  id: z.uuid().nullable(),
  subjectId: z.uuid(),
  subject: z.string(),
  date: Day,
  start: Time.nullable(),
  end: Time.nullable(),
  kind: z.enum(LESSON_KINDS).nullable(),
  /** `manual`, `calendar` or the id of a package */
  source: z.string(),
});
export type LessonView = z.output<typeof LessonViewSchema>;

export const AgendaSchema = z.object({
  today: Day,
  debts: z.array(TaskViewSchema),
  upcoming: z.array(TaskViewSchema),
  waiting: z.array(TaskViewSchema),
  undated: z.array(TaskViewSchema),
  /** the homework done lately, newest first */
  done: z.array(HomeworkViewSchema),
  subjects: z.array(SubjectNameSchema),
});
export type Agenda = z.output<typeof AgendaSchema>;

export const SubjectCardSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  teacher: z.string(),
  archived: z.boolean(),
  labs: z.array(z.object({ id: z.uuid(), title: z.string(), status: z.enum(LAB_STATUSES) })),
  submitted: z.number(),
  openHomework: z.number(),
  debts: z.number(),
  nextLesson: LessonViewSchema.nullable(),
});
export type SubjectCard = z.output<typeof SubjectCardSchema>;

export const SubjectsSchema = z.object({ today: Day, subjects: z.array(SubjectCardSchema) });
export type Subjects = z.output<typeof SubjectsSchema>;

export const NOTE_TARGETS = ["subject", "lab", "homework"] as const;
export type NoteTarget = (typeof NOTE_TARGETS)[number];

export const NoteViewSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  archived: z.boolean(),
  path: z.string().nullable(),
});
export type NoteView = z.output<typeof NoteViewSchema>;

export const NoteTakenSchema = z.object({ path: z.string().nullable() });

/** how a lab or homework stands in the module "tasks" */
export const TaskLinkViewSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("off") }),
  z.object({ state: z.literal("unavailable") }),
  /** `removed`: it was there and the owner took it out */
  z.object({ state: z.literal("none"), removed: z.boolean() }),
  z.object({ state: z.literal("linked"), path: z.string().nullable(), focusMinutes: z.number() }),
]);
export type TaskLinkView = z.output<typeof TaskLinkViewSchema>;

export const SubjectDetailSchema = z.object({
  today: Day,
  subject: z.object({
    id: z.uuid(),
    name: z.string(),
    teacher: z.string(),
    aliases: z.array(z.string()),
    archived: z.boolean(),
  }),
  labs: z.array(LabViewSchema),
  homework: z.array(HomeworkViewSchema),
  files: z.array(FileViewSchema),
  lessons: z.array(LessonViewSchema),
  /** null while there is no module of notes */
  notes: z.array(NoteViewSchema).nullable(),
  /** the subjects it could be merged into */
  others: z.array(SubjectNameSchema),
});
export type SubjectDetail = z.output<typeof SubjectDetailSchema>;

export const ItemSchema = z.object({
  today: Day,
  task: TaskViewSchema,
  subjects: z.array(SubjectNameSchema),
  taskLink: TaskLinkViewSchema,
  /** null while there is no module of notes */
  notes: z.array(NoteViewSchema).nullable(),
});
export type Item = z.output<typeof ItemSchema>;

export const ScheduleSchema = z.object({
  today: Day,
  calendarId: z.string().nullable(),
  calendars: z.array(z.object({ id: z.string(), name: z.string() })),
  sources: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      syncedAt: z.iso.datetime(),
      lessons: z.number(),
    }),
  ),
  lessons: z.array(LessonViewSchema),
  /** titles of the chosen calendar no subject claims */
  unmatched: z.array(z.string()),
  subjects: z.array(SubjectNameSchema),
});
export type Schedule = z.output<typeof ScheduleSchema>;

export const IdQuerySchema = z.object({ id: z.uuid() });

export const UploadBodySchema = z.object({
  target: z.uuid(),
  role: z.enum(FILE_ROLES),
  name: z.string().trim().min(1).max(MAX_FILE_NAME),
  mime: z.string().max(120),
  bytes: z.number().int().min(1),
});
export const UploadStartedSchema = z.object({
  id: z.uuid(),
  chunks: z.number().int().min(1),
  chunkBytes: z.number().int().min(1),
});
export const ChunkQuerySchema = z.object({ id: z.uuid(), n: z.coerce.number().int().min(0) });
export const ChunkBodySchema = z.object({
  data: z.base64().max(Math.ceil(Math.min(CHUNK_BYTES, MAX_FILE_BYTES) / 3) * 4),
});
export const ChunkStoredSchema = z.object({ n: z.number() });
export const UploadDoneSchema = z.object({ id: z.uuid() });

export const ErrorBodySchema = z.object({ code: z.enum(ERROR_CODES) });
