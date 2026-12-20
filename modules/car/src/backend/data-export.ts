import type { DataExportProvider, OwnerContext } from "@mosaic/sdk";
import { tireStates } from "./actions/tire-states.ts";
import { toCsv } from "./csv.ts";
import { carViews, entryView, fileView, tireSetView } from "./present.ts";
import type { Services } from "./services.ts";

async function garageOf(services: Services, who: OwnerContext) {
  const cars = await services.cars.list(who.userId);
  const views = await carViews(services, who.userId, cars);
  return Promise.all(
    cars.map(async (car, index) => {
      const [journal, tires, reminders, schedule, policies, papers] = await Promise.all([
        services.entries.journal(who.userId, car.id),
        tireStates(services, who, car),
        services.reminders.list(who.userId, car.id),
        services.schedule.list(who.userId, car.id),
        services.policies.list(who.userId, car.id),
        services.files.ofPolicies(who.userId, car.id),
      ]);
      return {
        car: views[index],
        records: journal.map((entry) => entryView(entry, who)),
        tires: tires.map((state) => tireSetView(state, who)),
        reminders,
        schedule,
        // the bytes stay in the library of artifacts, the export names them
        policies: policies.map((policy) => ({
          ...policy,
          files: papers.filter((file) => file.policyId === policy.id).map(fileView),
        })),
      };
    }),
  );
}

/** the garage as JSON and the journal of every car as a table a spreadsheet opens */
export function carDataExport(services: Services): DataExportProvider {
  return async (who) => {
    const garage = await garageOf(services, who);
    return {
      data: JSON.parse(
        JSON.stringify({
          cars: garage,
          drivers: await services.drivers.list(who.userId),
          payouts: await services.payouts.list(who.userId),
        }),
      ),
      files: garage.map((item, index) => ({
        path: `journal-${index + 1}.csv`,
        content: toCsv(item.records),
      })),
    };
  };
}
