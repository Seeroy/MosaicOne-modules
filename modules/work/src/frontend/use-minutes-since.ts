import { useEffect, useState } from "react";

const TICK_MS = 5000;

/** Whole minutes passed since the data arrived, so a wrong browser clock does not matter */
export function useMinutesSince(updatedAt: number, ticking: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [ticking]);
  return ticking ? Math.max(0, Math.floor((now - updatedAt) / 60_000)) : 0;
}
