import type { OwnerContext } from "@mosaic/sdk";
import {
  dotDate,
  tireAgeYears,
  tireCondition,
  tireMileage,
  tireWarnings,
} from "../../domain/tires.ts";
import { dayOf } from "../../shared/days.ts";
import type { Car, MountRow, TireSet, Wheel } from "../model.ts";
import type { Services } from "../services.ts";
import { odometerOf } from "./cars.ts";

export interface TireSetState {
  set: TireSet;
  wheels: Wheel[];
  mounts: MountRow[];
  mileage: number;
  /** on the car since it was put on this time */
  seasonMileage: number | null;
  /** when the set that is on the car was put on, null for one in storage */
  mountedAt: Date | null;
  ageYears: number | null;
  warnings: ReturnType<typeof tireWarnings>;
  condition: ReturnType<typeof tireCondition>;
}

/** every set of a car with what has been driven on it and what is worth a look */
export async function tireStates(
  services: Services,
  who: OwnerContext,
  car: Car,
): Promise<TireSetState[]> {
  const [sets, mounts, odometer] = await Promise.all([
    services.tires.sets(who.userId, car.id),
    services.tires.mounts(who.userId, car.id),
    odometerOf(services, who.userId, car),
  ]);
  const wheels = await services.tires.wheels(
    who.userId,
    sets.map((set) => set.id),
  );
  const now = services.now();
  const month = Number(dayOf(now, who.timeZone).slice(5, 7));
  const order = { mounted: 0, stored: 1, retired: 2 } as const;
  return sets
    .toSorted((a, b) => order[a.status] - order[b.status])
    .map((set) => {
      const own = mounts.filter((mount) => mount.setId === set.id);
      const ofSet = wheels.filter((wheel) => wheel.setId === set.id);
      const mileage = tireMileage(set.initialMileage, own, odometer);
      // the oldest wheel decides the age of the set
      const dates = [set, ...ofSet]
        .map((item) => dotDate(item.dotWeek, item.dotYear))
        .filter((date) => date !== null);
      const produced =
        dates.length > 0 ? new Date(Math.min(...dates.map((date) => date.getTime()))) : null;
      const ageYears = tireAgeYears(produced, now);
      const open = own.find((mount) => mount.removedAt === null);
      return {
        set,
        wheels: ofSet,
        mounts: own,
        mileage,
        seasonMileage:
          open && odometer !== null ? Math.max(0, odometer - open.mountedOdometer) : null,
        mountedAt: set.status === "mounted" ? (open?.mountedAt ?? null) : null,
        ageYears,
        warnings: tireWarnings(
          {
            season: set.season,
            studded: set.studded,
            mileage,
            ageYears,
            mounted: set.status === "mounted",
          },
          month,
        ),
        condition: tireCondition(set.season, set.studded, mileage, ageYears),
      };
    });
}
