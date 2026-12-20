import { type OwnerContext, uuidsOf } from "@mosaic/sdk";
import { dayOf } from "../../shared/days.ts";
import { CarError } from "../errors.ts";
import type { TireSetInput, TireSwapFields, WheelInput } from "../../shared/input.ts";
import { MAX_TIRE_SETS_PER_CAR } from "../../shared/limits.ts";
import { toMinor } from "../../shared/units.ts";
import type { Car, TireSet, TireSetFields, Wheel } from "../model.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import { wordsOf } from "../words.ts";
import { findCar, mustBeOwned, mustCar, odometerOf } from "./cars.ts";
import { momentOrNow, mustMoment } from "./dates.ts";
import { given } from "./values.ts";

export const setTitle = (set: TireSet | TireSetFields, locale: string): string =>
  [set.brand, set.model].filter(Boolean).join(" ") || wordsOf(locale)(`seasonSet.${set.season}`);

export async function mustSet(
  stores: Pick<Stores, "tires">,
  userId: string,
  ref: string,
): Promise<TireSet> {
  const [valid] = uuidsOf([ref]);
  const set = valid ? await stores.tires.set(userId, valid) : null;
  if (!set) throw new CarError("CAR_TIRE_SET_UNKNOWN", `no tyre set ${ref}, see car.tires`);
  return set;
}

/** a set by id, or by the words it is called among the sets of the car */
async function namedSet(stores: Stores, userId: string, car: Car, ref: string): Promise<TireSet> {
  const sets = await stores.tires.sets(userId, car.id);
  const wanted = ref.toLocaleLowerCase();
  const found =
    sets.find((set) => set.id === ref) ??
    sets.find(
      (set) => [set.brand, set.model].filter(Boolean).join(" ").toLocaleLowerCase() === wanted,
    );
  if (!found) throw new CarError("CAR_TIRE_SET_UNKNOWN", `no tyre set ${ref}, see car.tires`);
  return found;
}

type SetPatch = Omit<TireSetInput, "id" | "car" | "retire" | "restore" | "mountedOn">;

const fieldsOf = (patch: SetPatch, before: TireSetFields): TireSetFields => ({
  ...before,
  brand: given<string | null>(patch.brand, before.brand),
  model: given<string | null>(patch.model, before.model),
  size: given<string | null>(patch.size, before.size),
  season: patch.season ?? before.season,
  studded: patch.studded ?? before.studded,
  dotWeek: given<number | null>(patch.dotWeek, before.dotWeek),
  dotYear: given<number | null>(patch.dotYear, before.dotYear),
  initialMileage: patch.initialMileage ?? before.initialMileage,
  storage: given<string | null>(patch.storage, before.storage),
  note: given<string | null>(patch.note, before.note),
});

async function addSet(stores: Stores, userId: string, car: Car, patch: SetPatch): Promise<string> {
  if (!patch.season) throw new CarError("CAR_MISSING_VALUE", "ask the owner for the season");
  if ((await stores.tires.sets(userId, car.id)).length >= MAX_TIRE_SETS_PER_CAR) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_TIRE_SETS_PER_CAR} tyre sets of a car`);
  }
  const empty: TireSetFields = {
    carId: car.id,
    brand: null,
    model: null,
    size: null,
    season: patch.season,
    studded: null,
    dotWeek: null,
    dotYear: null,
    initialMileage: 0,
    status: "stored",
    retiredAt: null,
    retiredReason: null,
    storage: null,
    note: null,
  };
  return stores.tires.insert(userId, fieldsOf(patch, empty));
}

export interface SetChange {
  id: string;
  /** null for a set that was just made */
  before: TireSet | null;
  /** where the change left the set */
  after: TireSet["status"];
  /** the stay that retiring closed */
  closed: string | null;
  /** the stay whose first day was moved, with the moment it had */
  moved: { id: string; at: Date } | null;
}

/** the day a set that is on the car was put on; the same day keeps the time it had */
async function moveMount(
  services: Pick<Services, "now">,
  stores: Stores,
  who: OwnerContext,
  set: TireSet,
  day: string,
): Promise<SetChange["moved"]> {
  const mounts = await stores.tires.mounts(who.userId, set.carId);
  const open = mounts.find((mount) => mount.setId === set.id && mount.removedAt === null);
  if (!open || dayOf(open.mountedAt, who.timeZone) === day) return null;
  const at = mustMoment(day, who);
  if (at > services.now()) {
    throw new CarError("CAR_BAD_DATE", "the set cannot be put on later than today");
  }
  await stores.tires.setMountedAt(who.userId, open.id, at);
  return { id: open.id, at: open.mountedAt };
}

export async function saveTireSet(
  services: Services,
  who: OwnerContext,
  input: TireSetInput,
): Promise<SetChange> {
  const { id, car: carRef, retire, restore, mountedOn, ...patch } = input;
  return services.atomic(async (stores) => {
    if (id === undefined) {
      const car = mustBeOwned(await findCar(stores, who.userId, carRef));
      return {
        id: await addSet(stores, who.userId, car, patch),
        before: null,
        after: "stored",
        closed: null,
        moved: null,
      };
    }
    const before = await mustSet(stores, who.userId, id);
    let after: TireSet = { ...before, ...fieldsOf(patch, before) };
    let closed: string | null = null;
    let moved: SetChange["moved"] = null;
    if (mountedOn !== undefined && before.status === "mounted") {
      moved = await moveMount(services, stores, who, before, mountedOn);
    }
    if (retire) {
      // a set that is on the car comes off at the present odometer
      const car = await mustCar(stores, who.userId, before.carId);
      const mounts = await stores.tires.mounts(who.userId, car.id);
      const open = mounts.find((mount) => mount.setId === id && mount.removedAt === null);
      if (open) {
        const odometer = (await odometerOf(stores, who.userId, car)) ?? open.mountedOdometer;
        await stores.tires.setRemoval(who.userId, open.id, {
          removedAt: services.now(),
          removedOdometer: Math.max(open.mountedOdometer, odometer),
        });
        closed = open.id;
      }
      after = { ...after, status: "retired", retiredAt: services.now(), retiredReason: retire };
    } else if (restore && before.status === "retired") {
      after = { ...after, status: "stored", retiredAt: null, retiredReason: null };
    }
    await stores.tires.update(who.userId, after);
    return { id, before, after: after.status, closed, moved };
  });
}

export async function undoTireSet(
  services: Services,
  userId: string,
  done: SetChange,
): Promise<void> {
  await services.atomic(async (stores) => {
    const { before } = done;
    if (!before) return stores.tires.remove(userId, done.id);
    const present = await stores.tires.set(userId, done.id);
    if (!present) return;
    const mounts = await stores.tires.mounts(userId, before.carId);
    const other = mounts.some((mount) => mount.removedAt === null && mount.setId !== done.id);
    // what was done with the set after the change stays
    const turned = before.status !== done.after && present.status === done.after;
    const { status, retiredAt, retiredReason } = turned ? before : present;
    await stores.tires.update(userId, {
      ...before,
      // two sets cannot be on the car at once
      status: turned && status === "mounted" && other ? "stored" : status,
      retiredAt,
      retiredReason,
    });
    if (turned && done.closed && !other) {
      await stores.tires.setRemoval(userId, done.closed, {
        removedAt: null,
        removedOdometer: null,
      });
    }
    if (done.moved) await stores.tires.setMountedAt(userId, done.moved.id, done.moved.at);
  });
}

export async function planSwap(
  services: Pick<Services, "now">,
  stores: Stores,
  who: OwnerContext,
  input: TireSwapFields,
) {
  const car = mustBeOwned(await findCar(stores, who.userId, input.car));
  if (input.odometer === undefined) {
    throw new CarError("CAR_MISSING_VALUE", "ask the owner for the odometer at the change");
  }
  const set = input.setId ? await namedSet(stores, who.userId, car, input.setId) : null;
  if (set?.status === "retired") {
    throw new CarError("CAR_TIRE_SET_RETIRED", "the set is retired, restore it first");
  }
  if (!set && !input.season) {
    throw new CarError("CAR_MISSING_VALUE", "ask which set was put on, or the season of a new one");
  }
  return { car, set, odometer: input.odometer, at: momentOrNow(input.date, who, services.now()) };
}

/** takes off what is on the car and puts the chosen or a new set on, which is also a line of the journal */
export async function writeSwap(
  services: Pick<Services, "now">,
  stores: Stores,
  who: OwnerContext,
  input: TireSwapFields,
  source: "manual" | "chat",
): Promise<{ id: string; setId: string }> {
  const { car, set, odometer, at } = await planSwap(services, stores, who, input);
  const setId = set?.id ?? (await addSet(stores, who.userId, car, input));
  const mounts = await stores.tires.mounts(who.userId, car.id);
  const open = mounts.filter((mount) => mount.removedAt === null);
  for (const mount of open.filter((item) => item.setId !== setId)) {
    await stores.tires.setRemoval(who.userId, mount.id, {
      removedAt: at,
      removedOdometer: odometer,
    });
    const off = await mustSet(stores, who.userId, mount.setId);
    await stores.tires.update(who.userId, { ...off, status: "stored" });
  }
  if (!open.some((mount) => mount.setId === setId)) {
    await stores.tires.mount(who.userId, {
      setId,
      mountedAt: at,
      mountedOdometer: odometer,
      removedAt: null,
      removedOdometer: null,
    });
  }
  const on = await mustSet(stores, who.userId, setId);
  await stores.tires.update(who.userId, { ...on, status: "mounted" });
  const id = await stores.entries.insert(
    who.userId,
    {
      carId: car.id,
      type: "tires",
      at,
      odometer,
      cost: input.cost === undefined ? null : toMinor(input.cost),
      title: wordsOf(who.locale)("swap.title", { set: setTitle(on, who.locale) }).slice(0, 120),
      place: input.place ?? null,
      note: null,
      source,
      volumeMl: null,
      grade: null,
      fullTank: null,
      missedPrevious: null,
      onboardConsumption: null,
      tireAction: "seasonal_swap",
      season: on.season,
      category: null,
    },
    [],
  );
  return { id, setId };
}

export async function saveWheel(
  services: Services,
  userId: string,
  input: WheelInput,
): Promise<{ setId: string; position: Wheel["position"]; before: Wheel | null }> {
  const set = await mustSet(services, userId, input.setId);
  const before =
    (await services.tires.wheels(userId, [set.id])).find(
      (wheel) => wheel.position === input.position,
    ) ?? null;
  await services.tires.saveWheel(userId, {
    setId: set.id,
    position: input.position,
    dotWeek: given<number | null>(input.dotWeek, before?.dotWeek ?? null),
    dotYear: given<number | null>(input.dotYear, before?.dotYear ?? null),
    note: given<string | null>(input.note, before?.note ?? null) || null,
  });
  return { setId: set.id, position: input.position, before };
}

export async function undoWheel(
  services: Services,
  userId: string,
  done: Awaited<ReturnType<typeof saveWheel>>,
): Promise<void> {
  if (!done.before) return services.tires.removeWheel(userId, done.setId, done.position);
  // the set may be deleted by now
  if (await services.tires.set(userId, done.setId)) {
    await services.tires.saveWheel(userId, done.before);
  }
}
