import type { Described } from "../../shared/contract.ts";
import type { ProgramRef, WorkoutFields } from "../../shared/input.ts";

/** What the window of a workout shows: one of the journal, or a new one with what is already known */
export type Opened =
  | { kind: "saved"; id: string }
  | {
      kind: "new";
      fields: WorkoutFields & { program?: ProgramRef };
      unread?: Described["unparsed"];
    };
