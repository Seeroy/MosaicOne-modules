import { defineTool, type ToolDefinition, type ToolRunContext } from "@mosaic/sdk";
import { z } from "zod";
import { CarRef, Day } from "../../shared/input.ts";
import { ENTRY_TYPES } from "../../shared/kinds.ts";
import { findCar } from "../actions/cars.ts";
import { pickedRange } from "../actions/dates.ts";
import { carFile, keepReport, type ReportOptions } from "../actions/reports.ts";
import type { Services } from "../services.ts";
import { LABELS } from "./labels.ts";

const CsvInput = z.object({
  car: CarRef.optional(),
  type: z.enum(ENTRY_TYPES).optional(),
  from: Day.optional(),
  to: Day.optional(),
});

export function reportTools(services: Services): ToolDefinition[] {
  const make = async (run: ToolRunContext, ref: string | undefined, options: ReportOptions) => {
    const car = await findCar(services, run.userId, ref);
    const file = await carFile(services, run, car, options);
    const artifact = await keepReport(services, run.userId, car, file);
    return { car: car.name, records: file.records, artifact };
  };

  return [
    defineTool({
      name: "car.report",
      label: LABELS.report,
      description:
        "A PDF report of the whole history of a car: its facts, spending, fuel, maintenance, tyres and journal, without policies and names, to hand to a buyer. The file appears in the chat by itself",
      kind: "read",
      input: z.object({ car: CarRef.optional() }),
      run: ({ input, ctx }) => make(ctx, input.car, { kind: "pdf" }),
    }),
    defineTool({
      name: "car.export_csv",
      label: LABELS.csv,
      description:
        "The journal of a car as a CSV table for a spreadsheet, whole or by type and dates. The file appears in the chat by itself",
      kind: "read",
      input: CsvInput,
      run: ({ input: { car, type, ...dates }, ctx }) =>
        make(ctx, car, { kind: "csv", type, range: pickedRange(dates, ctx.timeZone) }),
    }),
  ];
}
