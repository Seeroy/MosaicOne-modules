import { type OwnerContext, utcToLocal } from "@mosaic/sdk";
import { firstOfMorning, lastOfEvening, MORNING_FROM } from "../../domain/day-facts.ts";
import { planTonight, type Tonight } from "../../domain/tonight.ts";
import { lastDays, shiftDay } from "../../shared/days.ts";
import type { Outside } from "../../shared/kinds.ts";
import { USUAL_DAYS } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { readSettings } from "../settings.ts";
import { busyEvents } from "../sources/calendar.ts";
import { dayLoads } from "../sources/sport.ts";
import { tasksDue } from "../sources/tasks.ts";

export interface Advice extends Tonight {
  /** what could not be asked, so the advice does not count it */
  unavailable: Outside[];
}

/** a tomorrow with fewer tasks than this is not worth a line */
const MANY_TASKS = 4;
const HEAVY_TASK_MINUTES = 240;

export async function adviceTonight(services: Services, who: OwnerContext): Promise<Advice> {
  const now = services.now();
  const clock = utcToLocal(now, who.timeZone);
  const date = clock.slice(0, 10);
  // after midnight the night still belongs to the evening before
  const today = clock.slice(11) < MORNING_FROM ? shiftDay(date, -1) : date;
  const tomorrow = shiftDay(today, 1);
  const [settings, nights, events, loads, tasks] = await Promise.all([
    readSettings(services.ctx),
    services.nights.range(who.userId, lastDays(today, USUAL_DAYS)),
    busyEvents(services, who, { from: today, to: shiftDay(tomorrow, 1) }),
    dayLoads(services, who.userId, { from: today, to: shiftDay(tomorrow, 1) }),
    tasksDue(services, who.userId, tomorrow),
  ]);
  const morning = events && firstOfMorning(events, tomorrow);
  const evening = events && lastOfEvening(events, today);
  // an evening that is already over holds nobody
  const ahead = evening && evening.end > clock ? evening : null;
  const planned = loads?.find((day) => day.date === tomorrow)?.planned;
  const plan = planTonight({
    today,
    targetMinutes: settings.targetMinutes,
    latency: settings.fallAsleepMinutes,
    prep: settings.prepMinutes,
    wakeSetting: settings.wakeTime,
    nights,
    morning: morning && { title: morning.title, time: morning.start.slice(11) },
    evening: ahead && { title: ahead.title, until: ahead.end.slice(11) },
    tasks:
      tasks && (tasks.count >= MANY_TASKS || tasks.minutes >= HEAVY_TASK_MINUTES) ? tasks : null,
    hardToday: loads?.some((day) => day.date === today && day.level === "hard") ?? false,
    workoutTomorrow: planned && planned.workouts > 0 ? { start: planned.start } : null,
  });
  const unavailable: Outside[] = [];
  if (events === null) unavailable.push("calendar");
  if (loads === null) unavailable.push("sport");
  if (tasks === null) unavailable.push("tasks");
  return { ...plan, unavailable };
}
