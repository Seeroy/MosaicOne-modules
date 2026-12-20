/** money and fuel are stored whole: minor units of the currency and millilitres */
export const toMinor = (amount: number): number => Math.round(amount * 100);
export const fromMinor = (minor: number): number => minor / 100;
export const toMl = (liters: number): number => Math.round(liters * 1000);
export const fromMl = (ml: number): number => ml / 1000;

export const round = (value: number, digits = 2): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};
