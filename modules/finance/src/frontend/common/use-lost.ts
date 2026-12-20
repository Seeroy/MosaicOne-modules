import { useState } from "react";

/** an id of the address that never matched a record, as opposed to one whose record was just deleted */
export function useLost(id: string | undefined, found: boolean): boolean {
  const [seen, setSeen] = useState<string>();
  if (found && seen !== id) setSeen(id);
  return id !== undefined && !found && seen !== id;
}
