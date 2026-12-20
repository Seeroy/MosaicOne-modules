import { type ScreenProps, useNavigate } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { isDay } from "../../shared/days.ts";
import type { Period } from "../../shared/kinds.ts";

export interface ViewState {
  period: Period;
  /** undefined stands for today */
  date: string | undefined;
  setPeriod: (period: Period) => void;
  setDate: (date: string) => void;
  openDay: (date: string) => void;
}

/** the period on screen: `/m/screentime/<date>` is that day, the list keeps the rest */
export function useView(
  params: ScreenProps["params"] | undefined,
  today: string | undefined,
): ViewState {
  const navigate = useNavigate();
  const linked = params?.["id"] !== undefined && isDay(params["id"]) ? params["id"] : undefined;
  const [kept, setKept] = useState<{ period: Period; date: string | undefined }>({
    period: "week",
    date: undefined,
  });
  const period = linked ? "day" : kept.period;
  const date = linked ?? kept.date;
  const openDay = (next: string): void => navigate(`/m/screentime/${next}`);
  return {
    period,
    date,
    openDay,
    setPeriod: (next) => {
      setKept({ period: next, date });
      if (linked) navigate("/m/screentime", { replace: true });
    },
    setDate: (next) => {
      if (linked) navigate(`/m/screentime/${next}`, { replace: true });
      else setKept({ period, date: next === today ? undefined : next });
    },
  };
}
