import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { CarRef, Day, Id, RecordIdInput } from "../../shared/input.ts";
import { PACE_WINDOWS, PERIODS, REPORT_KINDS } from "../../shared/kinds.ts";
import { findCar, mustCar, odometerOf } from "../actions/cars.ts";
import { insuranceOf } from "../actions/insurance-view.ts";
import { summaryOf } from "../actions/overview.ts";
import { overviewScreen } from "../actions/overview-screen.ts";
import { mustReminder, reminderStates } from "../actions/reminders.ts";
import { carFile } from "../actions/reports.ts";
import { shownCar } from "../actions/screens.ts";
import { paceScreen, statsScreen } from "../actions/stats-screen.ts";
import { CarError } from "../errors.ts";
import { reminderView } from "../present.ts";
import type { Services } from "../services.ts";
import { route } from "./answer.ts";

const OfCar = z.object({ car: Id.optional() });
const Dates = { from: Day.optional(), to: Day.optional() };

export function screenRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/overview", RecordIdInput, ({ id }, owner) =>
      overviewScreen(services, owner, id),
    ),
    route(
      "GET",
      "/stats",
      OfCar.extend({ period: z.enum(PERIODS).optional(), ...Dates }),
      async ({ car, ...query }, owner) =>
        statsScreen(services, owner, await shownCar(services, owner.userId, car), query),
    ),
    route(
      "GET",
      "/pace",
      OfCar.extend({ window: z.enum(PACE_WINDOWS).optional(), ...Dates }),
      async ({ car, ...query }, owner) =>
        paceScreen(services, owner, await shownCar(services, owner.userId, car), query),
    ),
    route("GET", "/insurance", OfCar, async ({ car }, owner) =>
      insuranceOf(services, owner, await shownCar(services, owner.userId, car)),
    ),
    // a notice about a cover knows only the policy it is about
    route("GET", "/policy", RecordIdInput, async ({ id }, owner) => {
      const policy = await services.policies.byId(owner.userId, id);
      if (!policy) throw new CarError("CAR_NOT_FOUND", `no policy with the id ${id}`);
      return insuranceOf(services, owner, await mustCar(services, owner.userId, policy.carId));
    }),
    route("GET", "/reminder", RecordIdInput, async ({ id }, owner) => {
      const reminder = await mustReminder(services, owner.userId, id);
      const car = await mustCar(services, owner.userId, reminder.carId);
      const summary = await summaryOf(services, owner, car);
      const states = await reminderStates(services, owner, car, summary.kmPerDay);
      const state = states.find((item) => item.reminder.id === reminder.id);
      if (!state) throw new CarError("CAR_NOT_FOUND", `no reminder with the id ${id}`);
      return {
        car: { id: car.id, name: car.name, currency: car.currency },
        odometer: await odometerOf(services, owner.userId, car),
        reminder: reminderView(state, owner),
      };
    }),
    // the screen saves the file in the browser, nothing is added to the library
    route(
      "POST",
      "/report",
      z.object({ car: CarRef, kind: z.enum(REPORT_KINDS) }),
      async ({ car: ref, kind }, owner) => {
        const car = await findCar(services, owner.userId, ref);
        const file = await carFile(services, owner, car, { kind });
        return {
          name: file.name,
          mime: file.mime,
          data: Buffer.from(file.content).toString("base64"),
        };
      },
    ),
  ];
}
