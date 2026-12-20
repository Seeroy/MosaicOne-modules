import { useCallback, useState } from "react";

/** a choice of the owner kept in the browser, so the list looks the same tomorrow; `read` knows the values that are allowed */
export function usePref<Value extends string>(
  key: string,
  initial: Value,
  read: (raw: string) => Value | undefined,
): [Value, (next: Value) => void] {
  const [value, setValue] = useState<Value>(() => {
    try {
      const kept = localStorage.getItem(`subscriptions.${key}`);
      return (kept === null ? undefined : read(kept)) ?? initial;
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next: Value) => {
      setValue(next);
      try {
        localStorage.setItem(`subscriptions.${key}`, next);
      } catch {
        // a private window keeps nothing, the choice lives until it closes
      }
    },
    [key],
  );
  return [value, set];
}
