export const numberOf = (value: string | number | null): number | null =>
  value === null ? null : Number(value);
