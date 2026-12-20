import { dayOf } from "../../shared/days.ts";
import { jobOf, lastDone } from "../actions/maintenance.ts";
import { setTitle } from "../actions/tires.ts";
import type { Entry, Reminder } from "../model.ts";
import { section, table, type Block } from "./blocks.ts";
import type { ReportData } from "./data.ts";
import type { Format } from "./format.ts";

const workOf = (entry: Entry, f: Format): string =>
  [entry.title ?? f.t(`types.${entry.type}`), ...entry.items.map((item) => `- ${item.name}`)].join(
    "\n",
  );

/** when a job was done for real: the journal says so, or the owner named a day after setting it up */
function doneWords(reminder: Reminder, { journal, schedule, who }: ReportData, f: Format): string {
  const found = lastDone(jobOf(reminder.title, schedule), journal);
  const named =
    reminder.lastDoneAt &&
    dayOf(reminder.lastDoneAt, who.timeZone) !== dayOf(reminder.createdAt, who.timeZone);
  const at = found?.at ?? (named ? reminder.lastDoneAt : null);
  if (!at) return "-";
  const odometer = found ? found.odometer : reminder.lastDoneOdometer;
  return [f.day(at), odometer === null ? "" : f.km(odometer)].filter(Boolean).join(", ");
}

export function maintenance(data: ReportData, f: Format): Block[] {
  const { journal, reminders } = data;
  const { t } = f;
  const works = journal.filter((entry) => entry.type === "repair" || entry.type === "tires");
  return [
    ...(reminders.length > 0
      ? [
          section(t("pdf.reminders")),
          table(
            [
              { title: t("pdf.work"), width: "*" },
              { title: t("pdf.lastDone"), width: "auto" },
              { title: t("pdf.state"), width: "auto" },
            ],
            reminders.map(({ reminder, status }) => [
              reminder.title,
              doneWords(reminder, data, f),
              t(`dueStates.${status.state}`),
            ]),
          ),
        ]
      : []),
    ...(works.length > 0
      ? [
          section(t("pdf.works")),
          table(
            [
              { title: t("fields.date"), width: "auto" },
              { title: t("fields.odometer"), width: "auto", right: true },
              { title: t("pdf.work"), width: "*" },
              { title: t("fields.cost"), width: "auto", right: true },
            ],
            works
              .toReversed()
              .map((entry) => [
                f.day(entry.at),
                f.km(entry.odometer),
                [workOf(entry, f), entry.place].filter(Boolean).join("\n"),
                f.money(entry.cost),
              ]),
          ),
        ]
      : []),
  ];
}

export function tyres({ tires, who }: ReportData, f: Format): Block[] {
  const { t } = f;
  if (tires.length === 0) return [];
  return [
    section(t("pdf.tires")),
    table(
      [
        { title: t("pdf.set"), width: "*" },
        { title: t("fields.size"), width: "auto" },
        { title: t("fields.season"), width: "auto" },
        { title: t("pdf.age"), width: "auto", right: true },
        { title: t("pdf.distance"), width: "auto", right: true },
        { title: t("pdf.state"), width: "auto" },
      ],
      tires.map(({ set, mileage, ageYears }) => [
        setTitle(set, who.locale),
        set.size ?? "-",
        t(`seasons.${set.season}`),
        ageYears === null ? "-" : t("units.years", { n: f.number(ageYears, 1) }),
        f.km(mileage),
        t(`tireStatuses.${set.status}`),
      ]),
    ),
  ];
}
