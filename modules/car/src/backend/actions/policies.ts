import { type OwnerContext, uuidsOf } from "@mosaic/sdk";
import { defaultPolicyEnd } from "../../domain/osago/calc.ts";
import { findTerritory } from "../../domain/osago/territory.ts";
import { CarError } from "../errors.ts";
import type { PolicyFields as PolicyInput } from "../../shared/insurance-input.ts";
import { MAX_POLICIES_PER_CAR, MAX_TITLE } from "../../shared/limits.ts";
import type { Car, EntryFields, Policy, PolicyFields } from "../model.ts";
import type { Stores } from "../stores/index.ts";
import { wordsOf } from "../words.ts";
import { findCar, mustBeOwned, mustCar, todayOf } from "./cars.ts";
import { mustDay, mustMoment } from "./dates.ts";
import { saveDriver } from "./drivers.ts";
import { given, minorOr } from "./values.ts";

export async function mustPolicy(stores: Stores, userId: string, id: string): Promise<Policy> {
  const [valid] = uuidsOf([id]);
  const policy = valid ? await stores.policies.byId(userId, valid) : null;
  if (!policy) throw new CarError("CAR_NOT_FOUND", `no policy with the id ${id}`);
  return policy;
}

/** the coefficient of a place, only when every match of the words agrees on it */
function territoryRate(territory: string): number | null {
  const rates = new Set(findTerritory(territory).map((match) => match.kt));
  return rates.size === 1 ? ([...rates][0] ?? null) : null;
}

export interface PolicyPlan {
  car: Car;
  before: Policy | null;
  fields: PolicyFields;
  /** the one it renews, whose drivers and place carry over */
  previous: Policy | null;
}

export async function planPolicy(
  stores: Stores,
  who: OwnerContext,
  input: PolicyInput,
): Promise<PolicyPlan> {
  const before = input.id ? await mustPolicy(stores, who.userId, input.id) : null;
  const car = before
    ? await mustCar(stores, who.userId, before.carId)
    : mustBeOwned(await findCar(stores, who.userId, input.car));
  const policies = await stores.policies.list(who.userId, car.id);
  if (!before && policies.length >= MAX_POLICIES_PER_CAR) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_POLICIES_PER_CAR} policies of a car`);
  }
  const previous = before ?? policies.find((policy) => policy.kind === input.kind) ?? null;
  const startsOn = input.startsOn ?? before?.startsOn;
  if (!startsOn) throw new CarError("CAR_MISSING_VALUE", "ask when the cover starts");
  // an end a year after the start follows it, one the owner named stays
  const follows = before && before.endsOn === defaultPolicyEnd(before.startsOn);
  const kept = input.startsOn !== undefined && follows ? undefined : before?.endsOn;
  const endsOn = input.endsOn ?? kept ?? defaultPolicyEnd(mustDay(startsOn));
  if (mustDay(endsOn) < mustDay(startsOn)) {
    throw new CarError("CAR_BAD_DATE", "the cover ends before it starts");
  }
  const territory = given<string | null>(input.territory, previous?.territory ?? null);
  const moved = input.territory !== undefined && input.territory !== previous?.territory;
  const kt = given<number | null>(
    input.kt,
    moved ? (territory ? territoryRate(territory) : null) : (previous?.kt ?? null),
  );
  return {
    car,
    before,
    previous,
    fields: {
      carId: car.id,
      kind: input.kind,
      insurer: given<string | null>(input.insurer, before?.insurer ?? null),
      number: given<string | null>(input.number, before?.number ?? null),
      startsOn,
      endsOn,
      premium: minorOr(input.premium, before?.premium ?? null),
      unlimitedDrivers: input.unlimitedDrivers ?? previous?.unlimitedDrivers ?? false,
      usageMonths: given<number | null>(input.usageMonths, previous?.usageMonths ?? null),
      territory,
      kt,
      sumInsured: minorOr(input.sumInsured, before?.sumInsured ?? null),
      franchise: minorOr(input.franchise, before?.franchise ?? null),
      note: given<string | null>(input.note, before?.note ?? null) || null,
    },
  };
}

/** the premium stands in the journal as a spending, which follows the policy */
async function writePayment(
  stores: Stores,
  who: OwnerContext,
  policyId: string,
  fields: PolicyFields,
  today: string,
): Promise<void> {
  const before = await stores.entries.paymentOf(who.userId, policyId);
  if (!fields.premium) {
    if (before) await stores.entries.remove(who.userId, before.id);
    return;
  }
  const t = wordsOf(who.locale);
  const title = [t(`policyKinds.${fields.kind}`), fields.insurer]
    .filter(Boolean)
    .join(", ")
    .slice(0, MAX_TITLE);
  if (before) {
    await stores.entries.update(who.userId, { ...before, cost: fields.premium, title });
    return;
  }
  // a cover bought ahead was paid today at the latest
  const day = fields.startsOn > today ? today : fields.startsOn;
  const payment: EntryFields = {
    carId: fields.carId,
    type: "expense",
    at: mustMoment(day, who),
    odometer: null,
    cost: fields.premium,
    title,
    place: null,
    note: null,
    source: "insurance",
    volumeMl: null,
    grade: null,
    fullTank: null,
    missedPrevious: null,
    onboardConsumption: null,
    tireAction: null,
    season: null,
    category: "insurance",
  };
  await stores.entries.insert(who.userId, payment, [], policyId);
}

/** writes a policy, its drivers and its payment; call it inside a transaction */
export async function writePolicy(
  stores: Stores,
  clock: { now: () => Date },
  who: OwnerContext,
  input: PolicyInput,
): Promise<{ id: string; updated: boolean }> {
  const { before, previous, fields } = await planPolicy(stores, who, input);
  const today = todayOf(clock, who);
  let driverIds = previous?.driverIds ?? [];
  if (input.drivers !== undefined) {
    driverIds = [];
    for (const driver of input.drivers) {
      driverIds.push((await saveDriver(stores, today, who.userId, driver)).id);
    }
  }
  const listed = fields.unlimitedDrivers ? [] : [...new Set(driverIds)];
  let id = before?.id;
  if (id) await stores.policies.update(who.userId, id, fields, listed);
  else id = await stores.policies.insert(who.userId, fields, listed);
  await writePayment(stores, who, id, fields, today);
  return { id, updated: before !== null };
}
