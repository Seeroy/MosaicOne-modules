import type { ModuleArtifact, ModuleArtifactInput, OwnerContext } from "@mosaic/sdk";
import { type Range, inRange } from "../../domain/stations.ts";
import { dayOf } from "../../shared/days.ts";
import { CarError } from "../errors.ts";
import type { EntryType, ReportKind } from "../../shared/kinds.ts";
import { toCsv } from "../csv.ts";
import type { Car } from "../model.ts";
import { entryView } from "../present.ts";
import { reportData } from "../report/data.ts";
import { renderReport } from "../report/pdf.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { refusedFiles } from "./refusal.ts";

export interface CarFile {
  name: string;
  title: string;
  mime: string;
  content: Uint8Array;
  kind: "pdf" | "table";
  records: number;
}

export interface ReportOptions {
  kind: ReportKind;
  type?: EntryType | undefined;
  range?: Range | undefined;
}

const fileName = (car: Car, extension: string): string =>
  `${car.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "car"}.${extension}`;

/** the PDF report of a car or its journal as a table */
export async function carFile(
  services: Services,
  who: OwnerContext,
  car: Car,
  { kind, type, range = {} }: ReportOptions,
): Promise<CarFile> {
  const t = wordsOf(who.locale);
  const date = dayOf(services.now(), who.timeZone);
  if (kind === "pdf") {
    const data = await reportData(services, who, car);
    if (data.journal.length === 0) throw new CarError("CAR_EMPTY_JOURNAL", "nothing to report yet");
    return {
      name: fileName(car, "pdf"),
      title: t("pdf.fileTitle", { car: car.name, date }),
      mime: "application/pdf",
      content: await renderReport(data),
      kind: "pdf",
      records: data.journal.length,
    };
  }
  const journal = (await services.entries.journal(who.userId, car.id)).filter(
    (entry) => (!type || entry.type === type) && inRange(entry.at, range),
  );
  if (journal.length === 0) throw new CarError("CAR_EMPTY_JOURNAL", "no records to export");
  return {
    name: fileName(car, "csv"),
    title: t("pdf.csvTitle", { car: car.name, date }),
    mime: "text/csv",
    content: new TextEncoder().encode(toCsv(journal.map((entry) => entryView(entry, who)))),
    kind: "table",
    records: journal.length,
  };
}

/** saves the file in the library of the owner, which the chat shows as a card */
export async function keepReport(
  services: Services,
  userId: string,
  car: Car,
  file: CarFile,
): Promise<ModuleArtifact> {
  const input: ModuleArtifactInput = {
    userId,
    kind: file.kind,
    title: file.title,
    content: file.content,
    mime: file.mime,
    sourceRef: car.id,
  };
  return services.ctx.artifacts.create(input).catch(refusedFiles);
}
