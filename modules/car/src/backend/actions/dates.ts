import { isRealDay, type OwnerContext } from "@mosaic/sdk";
import type { Range } from "../../domain/stations.ts";
import { endOfDay, momentOf, startOfDay } from "../../shared/days.ts";
import { CarError } from "../errors.ts";

const refuse = (value: string): never => {
  throw new CarError("CAR_BAD_DATE", `${value} is not a date`);
};

export const mustDay = (day: string): string => (isRealDay(day) ? day : refuse(day));

export const mustMoment = (value: string, who: OwnerContext): Date =>
  momentOf(value, who.timeZone) ?? refuse(value);

export const momentOrNow = (value: string | undefined, who: OwnerContext, now: Date): Date =>
  value === undefined ? now : mustMoment(value, who);

export interface Dates {
  from?: string | undefined;
  to?: string | undefined;
}

/** days the owner picked as a range of moments, either end may be open */
export const pickedRange = ({ from, to }: Dates, timeZone: string): Range => ({
  ...(from && { from: startOfDay(mustDay(from), timeZone) }),
  ...(to && { to: endOfDay(mustDay(to), timeZone) }),
});
