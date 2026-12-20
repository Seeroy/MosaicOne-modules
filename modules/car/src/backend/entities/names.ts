export const ENTITY = {
  car: "car",
  fuel: "fuel",
  repair: "repair",
  expense: "expense",
  mileage: "mileage",
  tireWork: "tireWork",
  tireSwap: "tireSwap",
  schedule: "schedule",
  policy: "policy",
} as const;

export const cardOf = (entity: keyof typeof ENTITY): string => `car.${entity}-card`;
