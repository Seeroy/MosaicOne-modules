import { type OwnerContext, utcToLocal } from "@mosaic/sdk";
import type {
  CarView,
  EntryView,
  FileView,
  ReminderView,
  SummaryView,
  TireSetView,
} from "../shared/contract.ts";
import { dayOf } from "../shared/days.ts";
import { fromMinor, fromMl, round } from "../shared/units.ts";
import { odometerOf } from "./actions/cars.ts";
import type { Summary } from "./actions/overview.ts";
import { pricePerLiter } from "./actions/records.ts";
import type { reminderStates } from "./actions/reminders.ts";
import { type TireSetState } from "./actions/tire-states.ts";
import { setTitle } from "./actions/tires.ts";
import type { Car, Entry, StoredFile } from "./model.ts";
import type { Services } from "./services.ts";
import { numberText, wordsOf } from "./words.ts";

export const units = (minor: number | null): number | null =>
  minor === null ? null : fromMinor(minor);
const rounded = (value: number | null, digits = 2): number | null =>
  value === null ? null : round(value, digits);

export const downloadPath = (artifactId: string): string => `/api/artifacts/${artifactId}/download`;

export const fileView = (file: StoredFile): FileView => ({
  id: file.id,
  name: file.name,
  mime: file.mime,
  path: downloadPath(file.artifactId),
});

export async function carViews(
  services: Services,
  userId: string,
  cars: readonly Car[],
): Promise<CarView[]> {
  return Promise.all(
    cars.map(async (car) => {
      const photo = (await services.files.ofCar(userId, car.id)).find(
        (file) => file.role === "photo",
      );
      return {
        id: car.id,
        name: car.name,
        make: car.make,
        model: car.model,
        year: car.year,
        color: car.color,
        plate: car.plate,
        bodyType: car.bodyType,
        engineVolume: car.engineCc === null ? null : car.engineCc / 1000,
        powerHp: car.powerHp,
        fuelType: car.fuelType,
        tankLiters: car.tankLiters,
        initialOdometer: car.initialOdometer,
        currency: car.currency,
        isCurrent: car.isCurrent,
        archived: car.archivedAt !== null,
        soldOn: car.soldOn,
        soldOdometer: car.soldOdometer,
        soldPrice: units(car.soldPrice),
        archiveNote: car.archiveNote,
        odometer: await odometerOf(services, userId, car),
        photo: photo ? downloadPath(photo.artifactId) : null,
      };
    }),
  );
}

export async function carView(services: Services, userId: string, car: Car): Promise<CarView> {
  const [view] = await carViews(services, userId, [car]);
  if (!view) throw new Error("a car lost its view");
  return view;
}

export const entryView = (entry: Entry, who: Pick<OwnerContext, "timeZone">): EntryView => ({
  id: entry.id,
  carId: entry.carId,
  type: entry.type,
  date: utcToLocal(entry.at, who.timeZone),
  odometer: entry.odometer,
  cost: units(entry.cost),
  title: entry.title,
  place: entry.place,
  note: entry.note,
  source: entry.source,
  liters: entry.volumeMl === null ? null : fromMl(entry.volumeMl),
  pricePerLiter: pricePerLiter(entry) ?? null,
  grade: entry.grade,
  fullTank: entry.fullTank,
  missedPrevious: entry.missedPrevious,
  onboardConsumption: entry.onboardConsumption,
  action: entry.tireAction,
  season: entry.season,
  category: entry.category,
  items: entry.items.map((item) => ({ ...item, unitPrice: units(item.unitPrice) })),
});

export const summaryView = (summary: Summary): SummaryView => ({
  odometer: summary.odometer,
  count: summary.count,
  monthCost: fromMinor(summary.month.total),
  consumption: rounded(summary.consumption, 1),
  consumptionMode: summary.consumptionMode,
  kmPerDay: rounded(summary.kmPerDay, 1),
  costPerDay: units(summary.costPerDay),
  fuel: summary.fuel && {
    liters: summary.fuel.liters,
    tankLiters: summary.fuel.tankLiters,
    remainingKm: summary.fuel.remainingKm,
    days: summary.fuel.days,
    share: round(summary.fuel.share),
  },
});

export const reminderView = (
  { reminder, status, progress, snoozedUntil }: Awaited<ReturnType<typeof reminderStates>>[number],
  who: Pick<OwnerContext, "timeZone">,
): ReminderView => ({
  id: reminder.id,
  title: reminder.title,
  intervalKm: reminder.intervalKm,
  intervalMonths: reminder.intervalMonths,
  lastDoneOn: reminder.lastDoneAt && dayOf(reminder.lastDoneAt, who.timeZone),
  lastDoneOdometer: reminder.lastDoneOdometer,
  active: reminder.active,
  state: status.state,
  kmLeft: status.kmLeft,
  daysLeft: status.daysLeft,
  progress: round(progress),
  dueOn: status.dueAt && dayOf(status.dueAt, who.timeZone),
  dueOdometer: status.dueOdometer,
  expectedOn: status.kmAt && dayOf(status.kmAt, who.timeZone),
  snoozedUntil,
});

export function tireSetView(
  state: TireSetState,
  who: Pick<OwnerContext, "locale" | "timeZone">,
): TireSetView {
  const { locale } = who;
  const t = wordsOf(locale);
  const { set } = state;
  return {
    id: set.id,
    title: setTitle(set, locale),
    brand: set.brand,
    model: set.model,
    size: set.size,
    season: set.season,
    studded: set.studded,
    dotWeek: set.dotWeek,
    dotYear: set.dotYear,
    initialMileage: set.initialMileage,
    status: set.status,
    retiredReason: set.retiredReason,
    storage: set.storage,
    note: set.note,
    mileage: state.mileage,
    seasonMileage: state.seasonMileage,
    mountedOn: state.mountedAt && dayOf(state.mountedAt, who.timeZone),
    condition: { percent: state.condition.percent, level: state.condition.level },
    warnings: state.warnings.map((warning) => ({
      level: warning.level,
      text: t(`tireWarnings.${warning.code}`, {
        ...("years" in warning && { n: numberText(warning.years, locale) }),
        ...("km" in warning && { km: numberText(warning.km, locale) }),
      }),
    })),
    wheels: state.wheels.map(({ position, dotWeek, dotYear, note }) => ({
      position,
      dotWeek,
      dotYear,
      note,
    })),
  };
}
