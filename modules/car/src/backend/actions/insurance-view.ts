import type { OwnerContext } from "@mosaic/sdk";
import {
  analyzeOsago,
  type DriverFacts,
  driverClasses,
  fullYears,
} from "../../domain/osago/calc.ts";
import { TARIFF_SOURCE } from "../../domain/osago/tariffs.ts";
import { coverState, shownCover } from "../../domain/policy-state.ts";
import type {
  DriverView,
  EstimateView,
  InsuranceData,
  PayoutView,
  PolicyView,
} from "../../shared/insurance-contract.ts";
import type { Car, Driver, Payout, Policy, StoredFile } from "../model.ts";
import { fileView, units } from "../present.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { todayOf } from "./cars.ts";

const policyView = (
  policy: Policy,
  drivers: readonly Driver[],
  files: readonly StoredFile[],
  today: string,
): PolicyView => {
  const { carId: _, driverIds, premium, sumInsured, franchise, ...rest } = policy;
  return {
    ...rest,
    ...coverState(policy, today),
    premium: units(premium),
    sumInsured: units(sumInsured),
    franchise: units(franchise),
    drivers: driverIds.flatMap((id) => drivers.find((driver) => driver.id === id)?.name ?? []),
    files: files.filter((file) => file.policyId === policy.id).map(fileView),
  };
};

const factsOf = (driver: Driver, payouts: readonly Payout[]): DriverFacts => ({
  name: driver.name,
  birthDate: driver.birthDate,
  licenseSince: driver.licenseSince,
  kbm: {
    knownClass: driver.kbmClass,
    knownPeriodYear: driver.kbmPeriodYear,
    claims: payouts
      .filter((payout) => payout.driverId === driver.id && payout.atFault)
      .map((payout) => payout.paidOn),
  },
});

function driverView(driver: Driver, payouts: readonly Payout[], today: string): DriverView {
  const facts = factsOf(driver, payouts);
  const classes = driverClasses(facts, today);
  return {
    id: driver.id,
    name: driver.name,
    birthDate: driver.birthDate,
    licenseSince: driver.licenseSince,
    isOwner: driver.isOwner,
    experienceYears: driver.licenseSince ? fullYears(driver.licenseSince, today) : null,
    claims: facts.kbm.claims.length,
    kbm: { class: classes.now.kbmClass, value: classes.now.kbm },
    next: {
      class: classes.next.kbmClass,
      value: classes.next.kbm,
      startsOn: classes.next.startsOn,
    },
    assumed: classes.assumed,
  };
}

const rounded = (value: number | null | undefined): number | null =>
  value === null || value === undefined ? null : Math.round(value);

/** what renewing the latest OSAGO would cost, by the tables of the Bank of Russia */
function estimateOf(
  car: Car,
  policy: Policy,
  drivers: readonly Driver[],
  payouts: readonly Payout[],
  locale: string,
  today: string,
): EstimateView {
  const t = wordsOf(locale);
  const premium = units(policy.premium);
  const { renewal } = analyzeOsago(
    {
      startsOn: policy.startsOn,
      endsOn: policy.endsOn,
      premium,
      unlimitedDrivers: policy.unlimitedDrivers,
      drivers: drivers
        .filter((driver) => policy.driverIds.includes(driver.id))
        .map((driver) => factsOf(driver, payouts)),
      powerHp: car.powerHp,
      usageMonths: policy.usageMonths,
      kt: policy.kt,
    },
    today,
  );
  const expected = rounded(renewal.premium?.expected);
  return {
    startsOn: renewal.startsOn,
    expected,
    min: rounded(renewal.premium?.min),
    max: rounded(renewal.premium?.max),
    difference: expected === null || premium === null ? null : Math.round(expected - premium),
    missing: [
      ...new Set(
        renewal.factors.missing.map((item) =>
          t(`osagoMissing.${item.code}`, { ...("name" in item && { name: item.name }) }),
        ),
      ),
    ],
    source: TARIFF_SOURCE,
  };
}

const NOTHING: InsuranceData = {
  car: null,
  osago: null,
  kasko: null,
  other: [],
  drivers: [],
  payouts: [],
  estimate: null,
};

export async function insuranceOf(
  services: Services,
  who: OwnerContext,
  car: Car | null,
): Promise<InsuranceData> {
  if (!car) return NOTHING;
  const [policies, drivers, payouts, files] = await Promise.all([
    services.policies.list(who.userId, car.id),
    services.drivers.list(who.userId),
    services.payouts.list(who.userId),
    services.files.ofPolicies(who.userId, car.id),
  ]);
  const today = todayOf(services, who);
  const view = (policy: Policy) => policyView(policy, drivers, files, today);
  const of = (kind: Policy["kind"]) =>
    shownCover(
      policies.filter((policy) => policy.kind === kind),
      today,
    );
  const osago = of("osago");
  const kasko = of("kasko");
  // the estimate renews the cover that runs the longest, which may be bought ahead
  const latest = policies.find((policy) => policy.kind === "osago");
  const named = (id: string | null) => drivers.find((driver) => driver.id === id)?.name ?? null;
  return {
    car: { id: car.id, name: car.name, currency: car.currency },
    osago: osago && view(osago),
    kasko: kasko && view(kasko),
    other: policies.filter((policy) => policy !== osago && policy !== kasko).map(view),
    drivers: drivers.map((driver) => driverView(driver, payouts, today)),
    payouts: payouts.map((payout): PayoutView => ({
      id: payout.id,
      driver: named(payout.driverId),
      date: payout.paidOn,
      amount: units(payout.amount),
      atFault: payout.atFault,
      note: payout.note,
    })),
    estimate:
      latest && car.currency === "RUB"
        ? estimateOf(car, latest, drivers, payouts, who.locale, today)
        : null,
  };
}
