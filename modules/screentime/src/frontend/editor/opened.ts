import type { Device } from "../../shared/kinds.ts";

/** what the window of the screen is over */
export type Opened =
  | { kind: "new"; date: string }
  | { kind: "saved"; date: string; device: Device }
  | { kind: "review"; id: string };
