export const ACCOUNT_KINDS = ["card", "cash", "savings", "other"] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

export const CATEGORY_KINDS = ["expense", "income"] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export const OPERATION_KINDS = ["expense", "income", "transfer"] as const;
export type OperationKind = (typeof OPERATION_KINDS)[number];

export const SOURCES = ["manual", "phrase", "receipt", "import"] as const;
export type Source = (typeof SOURCES)[number];

export const BUDGET_LEVELS = ["ok", "warn", "over"] as const;
export type BudgetLevel = (typeof BUDGET_LEVELS)[number];

export const CATEGORY_ICONS = [
  "basket",
  "food",
  "coffee",
  "transport",
  "home",
  "bills",
  "health",
  "clothes",
  "fun",
  "travel",
  "education",
  "gift",
  "pet",
  "sport",
  "work",
  "coins",
  "refund",
  "other",
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

export const isCategoryIcon = (value: string): value is CategoryIcon =>
  CATEGORY_ICONS.some((icon) => icon === value);
