import { z } from "zod";
import { createNotes } from "./clients/notes.ts";
import { createTasks } from "./clients/tasks.ts";
import type { StudyDb } from "./db.ts";
import type { Hub } from "./hub.ts";
import { createMemory } from "./memory.ts";
import { createSettings } from "./settings.ts";
import { createFileStore } from "./stores/file-store.ts";
import { createHomeworkStore } from "./stores/homework-store.ts";
import { createLabStore } from "./stores/lab-store.ts";
import { createLessonStore } from "./stores/lesson-store.ts";
import { createMirrorStore } from "./stores/mirror-store.ts";
import { createSubjectStore } from "./stores/subject-store.ts";
import { createUploadStore } from "./stores/upload-store.ts";
import { createTurns } from "./turns.ts";

/** Everything the parts of the module share; `now` is replaced in tests */
export function createServices(ctx: Hub, now: () => Date = () => new Date()) {
  const db = ctx.db<StudyDb>();
  const changed = ctx.events.define("study.changed", { version: 1, payload: z.object({}) });
  return {
    ctx,
    now,
    subjects: createSubjectStore(db),
    labs: createLabStore(db),
    homework: createHomeworkStore(db),
    lessons: createLessonStore(db),
    files: createFileStore(db),
    uploads: createUploadStore(db),
    memory: createMemory(ctx),
    mirrors: createMirrorStore(db),
    tasks: createTasks(ctx),
    notes: createNotes(ctx),
    settings: createSettings(ctx),
    inTurn: createTurns(),
    /** tells open screens and other modules that something of the owner changed */
    changed: (userId: string): Promise<void> => changed.emit({}, { userId }),
  };
}

export type Services = ReturnType<typeof createServices>;
