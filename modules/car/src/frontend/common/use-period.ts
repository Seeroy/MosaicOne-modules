import { useState } from "react";

export type Chosen<Value extends string> = Value | "dates";

/** a period picked by name or as two days, and the query that asks for it as `name` */
export function usePeriod<Value extends string>(name: string, initial: Chosen<Value>) {
  const [period, setPeriod] = useState<Chosen<Value>>(initial);
  const [range, setRange] = useState({ from: "", to: "" });
  const query: Record<string, string> = period === "dates" ? range : { [name]: period };
  return { period, setPeriod, range, setRange, query };
}
