const RU = {
  work: "Работа",
  noProject: "без проекта",
  stop: "Остановить",
  stopAt: (time: string): string => `Остановить в ${time}`,
  stopNow: "Остановить сейчас",
  stillRunning: "Таймер всё ещё идёт",
  runningSince: (what: string, since: string): string => `${what}, начало ${since}`,
  focusDone: (minutes: string): string => `Фокус ${minutes} завершён`,
  focusQuestion: "Засчитать в рабочее время?",
  count: "Засчитать",
  focusNote: "Фокус-сессия",
  calendarRunning: (what: string): string => `${what} · идёт`,
  today: (done: string): string => `Сегодня отработано: ${done}`,
  yesterday: (done: string): string => `Вчера отработано: ${done}`,
  week: (done: string, norm: string | null): string =>
    norm === null ? `За неделю: ${done}` : `За неделю: ${done} из ${norm}`,
  timerRuns: (what: string, since: string): string => `Таймер идёт: ${what} с ${since}`,
  remove: (what: string, when: string): string => `Удалить запись «${what}», ${when}`,
};

const EN: typeof RU = {
  work: "Work",
  noProject: "no project",
  stop: "Stop",
  stopAt: (time) => `Stop at ${time}`,
  stopNow: "Stop now",
  stillRunning: "The timer is still running",
  runningSince: (what, since) => `${what}, started ${since}`,
  focusDone: (minutes) => `Focus of ${minutes} is over`,
  focusQuestion: "Count it as working time?",
  count: "Count it",
  focusNote: "Focus session",
  calendarRunning: (what) => `${what} · running`,
  today: (done) => `Worked today: ${done}`,
  yesterday: (done) => `Worked yesterday: ${done}`,
  week: (done, norm) => (norm === null ? `This week: ${done}` : `This week: ${done} of ${norm}`),
  timerRuns: (what, since) => `The timer runs: ${what} since ${since}`,
  remove: (what, when) => `Delete the entry "${what}", ${when}`,
};

export type Words = typeof RU;

export const words = (locale: string): Words => (locale === "en" ? EN : RU);

/** What an entry is called: its project, else its note */
export const titleOf = (
  entry: { project: string | null; note: string },
  fallback: string,
): string => entry.project ?? (entry.note || fallback);
