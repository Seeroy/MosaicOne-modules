import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import {
  ChangeInput,
  CarChange,
  CheckBody,
  Day,
  FileIdBody,
  Id,
  PhotoBody,
  PolicyFileBody,
  RecordBody,
  RecordFileBody,
  RecordIdInput,
  ReminderDoneInput,
  ReminderSnoozeInput,
  TireSetInput,
  TireSwapFields,
} from "../../shared/input.ts";
import { ENTRY_TYPES, PERIODS } from "../../shared/kinds.ts";
import { MAX_ENTRIES_PER_CAR, MAX_TITLE, PAGE_SIZE } from "../../shared/limits.ts";
import { saveCar } from "../actions/cars.ts";
import { changed } from "../actions/changed.ts";
import { addPolicyFile, addReceipt, bytesOf, removeFile, setPhoto } from "../actions/files.ts";
import { rememberOwner } from "../actions/owner.ts";
import { changeRecord } from "../actions/records.ts";
import { recordList } from "../actions/record-list.ts";
import { completeReminder, snoozeReminder } from "../actions/reminders.ts";
import {
  addRecord,
  carScreen,
  checkRecord,
  garage,
  recordDetail,
  tiresScreen,
} from "../actions/screens.ts";
import { saveTireSet, writeSwap } from "../actions/tires.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { route } from "./answer.ts";
import { planRoutes } from "./plan-routes.ts";
import { screenRoutes } from "./screen-routes.ts";
import type { Write } from "./write.ts";

const RecordsQuery = z.object({
  car: Id.optional(),
  type: z.enum(ENTRY_TYPES).optional(),
  q: z.string().max(MAX_TITLE).optional(),
  period: z.enum(PERIODS).optional(),
  from: Day.optional(),
  to: Day.optional(),
  shown: z.coerce.number().int().min(1).max(MAX_ENTRIES_PER_CAR).default(PAGE_SIZE),
});

function readRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/garage", z.object({}), (_, owner) => garage(services, owner)),
    route("GET", "/car", RecordIdInput, ({ id }, owner) => carScreen(services, owner, id)),
    route("GET", "/records", RecordsQuery, (query, owner) => recordList(services, owner, query)),
    route("GET", "/record", RecordIdInput, ({ id }, owner) => recordDetail(services, owner, id)),
    route("GET", "/tires", z.object({ car: Id.optional() }), ({ car }, owner) =>
      tiresScreen(services, owner, car),
    ),
  ];
}

/** what the owner types into a form is written at once, deleting and archiving go through the tools */
function formRoutes(services: Services): HttpRoute[] {
  const write: Write = (path, schema, run) =>
    route("POST", path, schema, async (input, owner) => {
      await rememberOwner(services, owner);
      const saved = await run(input, owner);
      await changed(services, owner.userId, saved.id);
      return saved;
    });

  return [
    route("POST", "/record/check", CheckBody, ({ record, id }, owner) =>
      checkRecord(services, owner, record, id),
    ),
    write("/record", RecordBody, (body, owner) => addRecord(services, owner, body)),
    write("/record/change", ChangeInput, async (body, owner) => ({
      id: (await changeRecord(services, owner, body)).after.id,
    })),
    write("/record/file", RecordFileBody, ({ id, data, ...file }, { userId }) =>
      addReceipt(services, userId, id, { ...file, bytes: bytesOf(data) }),
    ),
    write("/policy/file", PolicyFileBody, ({ id, data, ...file }, { userId }) =>
      addPolicyFile(services, userId, id, { ...file, bytes: bytesOf(data) }),
    ),
    write("/file/remove", FileIdBody, ({ fileId }, { userId }) =>
      removeFile(services, userId, fileId),
    ),
    write("/car", CarChange, (body, owner) =>
      services.atomic((stores) =>
        saveCar(stores, owner, body, wordsOf(owner.locale)("car.unnamed")),
      ),
    ),
    write("/car/photo", PhotoBody, ({ car, data, ...file }, { userId }) =>
      setPhoto(services, userId, car, { ...file, bytes: bytesOf(data) }),
    ),
    write("/swap", TireSwapFields, (body, owner) =>
      services.atomic((stores) => writeSwap(services, stores, owner, body, "manual")),
    ),
    write("/tireset", TireSetInput, (body, owner) => saveTireSet(services, owner, body)),
    write("/reminder/done", ReminderDoneInput, (body, owner) =>
      completeReminder(services, owner, body),
    ),
    write("/reminder/snooze", ReminderSnoozeInput, (body, owner) =>
      snoozeReminder(services, owner, body),
    ),
    ...planRoutes(services, write),
  ];
}

export const carRoutes = (services: Services): HttpRoute[] => [
  ...readRoutes(services),
  ...screenRoutes(services),
  ...formRoutes(services),
];
