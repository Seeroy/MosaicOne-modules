// oxlint-disable-next-line typescript/triple-slash-reference -- an ambient module cannot be imported
/// <reference path="./pdfmake.d.ts" />
import pdfMake from "pdfmake/build/pdfmake.js";
import fonts from "pdfmake/build/vfs_fonts.js";
import { note, STYLES } from "./blocks.ts";
import type { ReportData } from "./data.ts";
import { formatOf } from "./format.ts";
import { history } from "./history.ts";
import { maintenance, tyres } from "./maintenance.ts";
import { overview } from "./overview.ts";
import { fuel, spending } from "./spending.ts";

// the fonts travel inside the bundle, an isolated host reads no files of the hub
pdfMake.addVirtualFileSystem(fonts);

/** the history of a car as a document to hand to a buyer */
export async function renderReport(data: ReportData): Promise<Uint8Array> {
  const f = formatOf(data);
  const parts = [overview, spending, fuel, maintenance, tyres, history];
  const document = pdfMake.createPdf({
    ...STYLES,
    pageSize: "A4",
    pageMargins: [40, 40, 40, 48],
    info: { title: f.t("pdf.title", { car: data.car.name }) },
    content: [...parts.flatMap((part) => part(data, f)), note(f.t("pdf.end"))],
    footer: (page: number, pages: number) => ({
      text: `${data.car.name} · ${page} / ${pages}`,
      alignment: "center",
      fontSize: 8,
      color: "#77736a",
      margin: [0, 16, 0, 0],
    }),
  });
  return new Uint8Array(await document.getBuffer());
}
