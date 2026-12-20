import { CarData, EntryDetail, GarageData, RecordList, TiresData } from "../../shared/contract.ts";
import { type Query, useRead } from "./use-read.ts";

export const useGarage = () => useRead("/garage", GarageData);

export const useCarData = (id: string) => useRead("/car", CarData, { id });

export const useRecords = (query: Query) => useRead("/records", RecordList, query);

export const useRecord = (id: string | undefined) =>
  useRead("/record", EntryDetail, { id }, { enabled: id !== undefined, keep: false });

export const useTires = (car: string) => useRead("/tires", TiresData, { car });
