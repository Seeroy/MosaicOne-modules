import { section, table, type Block } from "./blocks.ts";
import type { ReportData } from "./data.ts";
import type { Format } from "./format.ts";

export function history({ journal }: ReportData, f: Format): Block[] {
  const { t } = f;
  if (journal.length === 0) return [];
  return [
    section(t("pdf.history")),
    table(
      [
        { title: t("fields.date"), width: "auto" },
        { title: t("fields.odometer"), width: "auto", right: true },
        { title: t("pdf.record"), width: "*" },
        { title: t("fields.cost"), width: "auto", right: true },
      ],
      journal.toReversed().map((entry) => [
        f.day(entry.at),
        f.km(entry.odometer),
        [
          // the title of a premium names the insurer, which the report leaves out
          (entry.source === "insurance" ? null : entry.title) ??
            (entry.category ? t(`categories.${entry.category}`) : t(`types.${entry.type}`)),
          entry.volumeMl === null
            ? ""
            : t("units.liters", { n: f.number(entry.volumeMl / 1000, 2) }),
          entry.place ?? "",
        ]
          .filter(Boolean)
          .join(", "),
        entry.cost === null ? "" : f.money(entry.cost),
      ]),
    ),
  ];
}
