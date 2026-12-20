/** the word of the unit beside a number, by the name of its field; money takes the currency */
export const UNIT_KEYS: Readonly<Record<string, string>> = {
  odometer: "units.short.km",
  intervalKm: "units.short.km",
  lastDoneOdometer: "units.short.km",
  soldOdometer: "units.short.km",
  initialMileage: "units.short.km",
  intervalMonths: "units.short.months",
  usageMonths: "units.short.months",
  engineVolume: "units.short.litre",
  tankLiters: "units.short.litre",
  powerHp: "units.short.hp",
};

export const MONEY_FIELDS: ReadonlySet<string> = new Set([
  "cost",
  "premium",
  "sumInsured",
  "franchise",
  "soldPrice",
  "amount",
]);
