import type { ToolDefinition, ToolRunContext } from "@mosaic/sdk";
import {
  ArchiveInput,
  AttachInput,
  AttachPolicyInput,
  CarIdInput,
  ChangeInput,
  ReminderDoneInput,
  CarRef,
  ReminderInput,
  ReminderSnoozeInput,
  TireSetInput,
  WheelInput,
} from "../../shared/input.ts";
import { z } from "zod";
import { remindFromSchedule } from "../actions/schedule.ts";
import {
  archiveCar,
  findCar,
  letGo,
  putState,
  restoreCar,
  selectCar,
  settleCurrent,
} from "../actions/cars.ts";
import { attachToEntry, attachToPolicy } from "../actions/receipts.ts";
import { changeRecord, mustEntry } from "../actions/records.ts";
import {
  completeReminder,
  mustReminder,
  saveReminder,
  snoozeReminder,
  undoReminder,
} from "../actions/reminders.ts";
import { saveTireSet, saveWheel, undoTireSet, undoWheel } from "../actions/tires.ts";
import { entryView } from "../present.ts";
import type { Services } from "../services.ts";
import { LABELS } from "./labels.ts";
import {
  ArchiveSnapshot,
  AttachSnapshot,
  EntrySnapshot,
  ReminderSnapshot,
  ScheduleRemindersSnapshot,
  SelectSnapshot,
  SetSnapshot,
  WheelSnapshot,
} from "./snapshots.ts";
import { writeFactory } from "./write-factory.ts";

export function writeTools(services: Services): ToolDefinition[] {
  const write = writeFactory(services);

  const carName = async (ref: string, ctx: ToolRunContext): Promise<string> =>
    (await findCar(services, ctx.userId, ref)).name;

  const detach = async (
    { fileId, artifactId }: z.output<typeof AttachSnapshot>,
    { userId }: ToolRunContext,
  ): Promise<void> => {
    if (fileId === null) return;
    await services.files.remove(userId, fileId);
    await letGo(services, userId, artifactId, "chat");
  };

  return [
    write({
      name: "car.change_record",
      label: LABELS.change,
      description:
        "Change a record of the journal found with car.records: only the fields to change, null clears one",
      input: ChangeInput,
      snapshot: EntrySnapshot,
      run: async (input, ctx) => (await changeRecord(services, ctx, input)).before,
      back: (before, ctx) => services.atomic((stores) => stores.entries.update(ctx.userId, before)),
      answer: async (before, ctx) =>
        entryView(await mustEntry(services, ctx.userId, before.id), ctx),
    }),
    write({
      name: "car.attach_receipt",
      label: LABELS.attach,
      description: "Attach a photo or document the owner sent in this chat to a record that exists",
      input: AttachInput,
      snapshot: AttachSnapshot,
      run: (input, ctx) => attachToEntry(services, ctx, input.id, input.attachmentId),
      back: detach,
      answer: async (done) => ({ attached: done.fileId !== null }),
    }),
    write({
      name: "car.attach_policy",
      label: LABELS.attachPolicy,
      description:
        "Attach a photo or PDF of an insurance policy the owner sent in this chat to a policy that exists, found with car.insurance",
      input: AttachPolicyInput,
      snapshot: AttachSnapshot,
      run: (input, ctx) => attachToPolicy(services, ctx, input.id, input.attachmentId),
      back: detach,
      answer: async (done) => ({ attached: done.fileId !== null }),
    }),
    write({
      name: "car.select",
      label: LABELS.select,
      description: "Make a car the current one: records without a car go to it",
      input: CarIdInput,
      snapshot: SelectSnapshot,
      about: ({ car }, ctx) => carName(car, ctx),
      run: ({ car }, ctx) => selectCar(services, ctx, car),
      back: (done, ctx) =>
        services.atomic((stores) => settleCurrent(stores, ctx.userId, done.previous)),
      answer: async (done) => ({ current: done.id }),
    }),
    write({
      name: "car.archive",
      label: LABELS.archive,
      description:
        "The car was sold or is no longer used: it goes to the archive with its whole journal, no new records. Pass soldOn, soldOdometer and soldPrice when it was sold",
      input: ArchiveInput,
      snapshot: ArchiveSnapshot,
      about: ({ car }, ctx) => carName(car, ctx),
      run: (input, ctx) => archiveCar(services, ctx, input),
      back: (done, ctx) => putState(services, ctx.userId, done),
      answer: async (done) => ({ archived: done.id }),
    }),
    write({
      name: "car.restore",
      label: LABELS.restore,
      description: "Bring a car back from the archive",
      input: CarIdInput,
      snapshot: ArchiveSnapshot,
      about: ({ car }, ctx) => carName(car, ctx),
      run: ({ car }, ctx) => restoreCar(services, ctx, car),
      back: (done, ctx) => putState(services, ctx.userId, done),
      answer: async (done) => ({ restored: done.id }),
    }),
    write({
      name: "car.save_tire_set",
      label: LABELS.tireSet,
      description:
        "Add a set of tyres that lies in storage or change one; retire takes it out of use. Putting a set on the car is car.add_tire_swap",
      input: TireSetInput,
      snapshot: SetSnapshot,
      run: (input, ctx) => saveTireSet(services, ctx, input),
      back: (done, ctx) => undoTireSet(services, ctx.userId, done),
      answer: async (done) => ({ setId: done.id }),
    }),
    write({
      name: "car.save_wheel",
      label: LABELS.wheel,
      description: "Note one wheel of a set: its own DOT date or what is wrong with it",
      input: WheelInput,
      snapshot: WheelSnapshot,
      run: (input, ctx) => saveWheel(services, ctx.userId, input),
      back: (done, ctx) => undoWheel(services, ctx.userId, done),
      answer: async (done) => ({ setId: done.setId, position: done.position }),
    }),
    write({
      name: "car.save_reminder",
      label: LABELS.reminder,
      description:
        "Add or change a maintenance reminder of a car by distance, months or both: `напоминай менять масло каждые 10000 км или год`. A reminder about something else belongs to the reminders module",
      input: ReminderInput,
      snapshot: ReminderSnapshot,
      about: async (input, ctx) =>
        input.title ?? (input.id ? (await mustReminder(services, ctx.userId, input.id)).title : ""),
      run: (input, ctx) => saveReminder(services, ctx, input),
      back: (done, ctx) => undoReminder(services, ctx.userId, done),
      answer: async (done) => ({ reminderId: done.id }),
    }),
    write({
      name: "car.complete_reminder",
      label: LABELS.done,
      description:
        "The maintenance of a reminder was done: it counts again from that day and odometer",
      input: ReminderDoneInput,
      snapshot: ReminderSnapshot,
      about: async ({ id }, ctx) => (await mustReminder(services, ctx.userId, id)).title,
      run: (input, ctx) => completeReminder(services, ctx, input),
      back: (done, ctx) => undoReminder(services, ctx.userId, done),
      answer: async (done) => ({ reminderId: done.id }),
    }),
    write({
      name: "car.snooze_reminder",
      label: LABELS.snooze,
      description:
        "Keep a maintenance reminder quiet for 7, 14 or 30 days: it speaks again that morning, the due date and the count do not move",
      input: ReminderSnoozeInput,
      snapshot: ReminderSnapshot,
      about: async ({ id }, ctx) => (await mustReminder(services, ctx.userId, id)).title,
      run: (input, ctx) => snoozeReminder(services, ctx, input),
      back: (done, ctx) => undoReminder(services, ctx.userId, done),
      answer: async (done) => ({ reminderId: done.id }),
    }),
    write({
      name: "car.remind_from_schedule",
      label: LABELS.fromSchedule,
      description:
        "Make a maintenance reminder for every line of the schedule that has an interval and no reminder of its name yet",
      input: z.object({ car: CarRef.optional() }),
      snapshot: ScheduleRemindersSnapshot,
      run: ({ car }, ctx) => remindFromSchedule(services, ctx, car),
      back: async (done, ctx) => {
        for (const id of done.ids) await services.reminders.remove(ctx.userId, id);
      },
      answer: async (done) => ({ added: done.titles }),
    }),
  ];
}
