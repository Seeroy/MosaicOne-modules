const HOURS = "(?:часов|часа|час|ч|hours|hour|hrs|hr|h)";
const MINUTES = "(?:минуты|минута|минут|мин|м|minutes|minute|mins|min|m)";
const NUMBER = "(\\d+(?:[.,]\\d+)?)";
// a unit must not run into another word, `2 мес` is not two minutes
const END = "\\.?(?![a-zа-яё])";

const CLOCK = /^(\d{1,2}):([0-5]\d)$/;
const SPOKEN = new RegExp(
  `^(?:${NUMBER}\\s*${HOURS}${END})?\\s*(?:(?:и|and)\\s+)?(?:(\\d+)(?:\\s*${MINUTES}${END})?)?$`,
);
const ONLY_MINUTES = new RegExp(`^(\\d+)\\s*${MINUTES}${END}$`);

const amount = (text: string): number => Number(text.replace(",", "."));

/** whole minutes from `1:20`, `1 ч 20 мин`, `1.5h` or a bare number of minutes, null for anything else */
export function parseDuration(text: string): number | null {
  const value = text.trim().toLowerCase();
  if (value === "") return null;
  const clock = CLOCK.exec(value);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const minutes = ONLY_MINUTES.exec(value);
  if (minutes) return Number(minutes[1]);
  const spoken = SPOKEN.exec(value);
  if (!spoken) return null;
  const [, hours, rest] = spoken;
  if (hours === undefined && rest === undefined) return null;
  return Math.round(amount(hours ?? "0") * 60 + Number(rest ?? 0));
}

export function formatMinutes(minutes: number, locale: string): string {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  const [h, m] = locale === "ru" ? [" ч", " мин"] : ["h", "m"];
  if (hours === 0) return `${rest}${m}`;
  return rest === 0 ? `${hours}${h}` : `${hours}${h} ${rest}${m}`;
}

export const formatChange = (minutes: number, locale: string): string =>
  `${minutes > 0 ? "+" : minutes < 0 ? "-" : ""}${formatMinutes(Math.abs(minutes), locale)}`;
