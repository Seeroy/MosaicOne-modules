import { InsuranceData } from "../../shared/insurance-contract.ts";
import {
  OverviewData,
  PaceData,
  ReminderDetail,
  StatsData,
} from "../../shared/screens-contract.ts";
import { type Query, useRead } from "./use-read.ts";

export const useOverview = (id: string) => useRead("/overview", OverviewData, { id });

export const useStats = (query: Query) => useRead("/stats", StatsData, query);

export const usePace = (query: Query) => useRead("/pace", PaceData, query);

export const useReminder = (id: string) => useRead("/reminder", ReminderDetail, { id });

export const useInsurance = (car: string) => useRead("/insurance", InsuranceData, { car });
