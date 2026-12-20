/** what the one window of the screen shows */
export type Opened =
  | { kind: "new" }
  | { kind: "saved"; id: string }
  | { kind: "review"; id: string };
