import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { DriverInput, PayoutInput, PolicyFields } from "../../shared/insurance-input.ts";
import { CarRef, ReminderInput, ScheduleBody, WheelInput } from "../../shared/input.ts";
import { todayOf } from "../actions/cars.ts";
import { addPayout, saveDriver } from "../actions/drivers.ts";
import { writePolicy } from "../actions/policies.ts";
import { saveReminder } from "../actions/reminders.ts";
import { remindFromSchedule, replaceSchedule } from "../actions/schedule.ts";
import { saveWheel } from "../actions/tires.ts";
import type { Services } from "../services.ts";
import type { Write } from "./write.ts";

/** the forms of what is planned ahead: reminders, the schedule, wheels and insurance */
export const planRoutes = (services: Services, write: Write): HttpRoute[] => [
  write("/reminder", ReminderInput, (body, owner) => saveReminder(services, owner, body)),
  write("/schedule", ScheduleBody, (body, owner) =>
    services.atomic((stores) => replaceSchedule(stores, owner.userId, body)),
  ),
  write("/schedule/reminders", z.object({ car: CarRef.optional() }), async ({ car }, owner) => ({
    id: (await remindFromSchedule(services, owner, car)).carId,
  })),
  write("/wheel", WheelInput, async (body, owner) => ({
    id: (await saveWheel(services, owner.userId, body)).setId,
  })),
  write("/policy", PolicyFields, (body, owner) =>
    services.atomic((stores) => writePolicy(stores, services, owner, body)),
  ),
  write("/driver", DriverInput, (body, owner) =>
    services.atomic((stores) => saveDriver(stores, todayOf(services, owner), owner.userId, body)),
  ),
  write("/payout", PayoutInput, (body, owner) => addPayout(services, owner, body)),
];
