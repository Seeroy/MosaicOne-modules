export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const minutesOf = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export const timeOfMinutes = (minutes: number): string => {
  const kept = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(kept / 60)).padStart(2, "0")}:${String(kept % 60).padStart(2, "0")}`;
};
