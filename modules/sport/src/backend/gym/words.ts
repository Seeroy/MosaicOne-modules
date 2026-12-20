import { dayText } from "../../shared/days.ts";
import { daysText, visitsText } from "../../shared/gym/format.ts";
import type { MembershipStatus, UnchargedReason } from "../../shared/gym/states.ts";

export const longDay = (day: string, locale: string): string =>
  dayText(day, locale, { day: "numeric", month: "long" });

interface Words {
  module: string;
  /** the name of a membership whose club the owner never named */
  club: string;
  visit: string;
  open: string;
  checkIn: string;
  ends: (club: string, end: string) => string;
  left: (club: string, left: number) => string;
  endsSoon: (club: string, end: string, daysLeft: number) => string;
  ended: (club: string, end: string) => string;
  frozenUntil: (club: string, until: string) => string;
  statuses: Record<MembershipStatus, string>;
  uncharged: Record<UnchargedReason, string>;
  remains: (club: string, left: number, total: number) => string;
  unlimited: (club: string) => string;
  date: string;
  time: string;
  membership: string;
  workout: string;
  note: string;
  joins: string;
  joinsText: string;
  removeVisit: (day: string) => string;
  removeOwned: (title: string) => string;
  removeMembership: (club: string, visits: number) => string;
  alreadyMarked: (day: string) => string;
  commandHint: string;
  notUnderstood: string;
  nothing: string;
}

const RU: Words = {
  module: "Зал",
  club: "Зал",
  visit: "Посещение зала",
  open: "Открыть",
  checkIn: "Был в зале",
  ends: (club, end) => `Абонемент «${club}» заканчивается ${longDay(end, "ru")}`,
  left: (club, left) =>
    left === 0
      ? `Абонемент «${club}»: посещения закончились`
      : `Абонемент «${club}»: осталось ${visitsText(left, "ru")}`,
  endsSoon: (club, end, daysLeft) =>
    `${club}: действует до ${longDay(end, "ru")}, осталось ${daysText(daysLeft, "ru")}`,
  ended: (club, end) => `${club}: абонемент закончился ${longDay(end, "ru")}`,
  frozenUntil: (club, until) => `${club}: заморозка до ${longDay(until, "ru")}`,
  statuses: {
    active: "действует",
    frozen: "заморожен",
    upcoming: "ещё не начался",
    spent: "посещения кончились",
    expired: "закончился",
  },
  uncharged: {
    none: "без списания, абонемент не заведён",
    frozen: "без списания, абонемент заморожен",
    spent: "без списания, посещения в абонементе кончились",
    expired: "без списания, абонемент закончился",
    upcoming: "без списания, абонемент ещё не начался",
  },
  remains: (club, left, total) => `${club}: останется ${left} из ${total}`,
  unlimited: (club) => `${club}: безлимит, посещение посчитается`,
  date: "День",
  time: "Начало",
  membership: "Абонемент",
  workout: "Тренировка",
  note: "Заметка",
  joins: "Посещение",
  joinsText: "уже отмечено, тренировка добавится к нему без второго списания",
  removeVisit: (day) => `Удалить посещение за ${longDay(day, "ru")} и вернуть занятие в абонемент`,
  removeOwned: (title) =>
    `. Тренировка «${title}», записанная вместе с ним, удалится из журнала тренировок`,
  removeMembership: (club, visits) =>
    `Удалить абонемент «${club}». Посещения по нему (${visits}) останутся в истории`,
  alreadyMarked: (day) => `Посещение за ${longDay(day, "ru")} уже отмечено`,
  commandHint: "Напишите так: /sport_visit вчера присед 5 по 5 на 80",
  notUnderstood: "Не разобрал, что было сделано. Отметьте посещение: /sport_visit",
  nothing: "Абонемент не заведён. Добавьте его в разделе «Зал»",
};

const EN: Words = {
  module: "Gym",
  club: "Gym",
  visit: "Gym visit",
  open: "Open",
  checkIn: "I was there",
  ends: (club, end) => `Membership "${club}" ends on ${longDay(end, "en")}`,
  left: (club, left) =>
    left === 0
      ? `Membership "${club}": no visits left`
      : `Membership "${club}": ${visitsText(left, "en")} left`,
  endsSoon: (club, end, daysLeft) =>
    `${club}: valid until ${longDay(end, "en")}, ${daysText(daysLeft, "en")} left`,
  ended: (club, end) => `${club}: the membership ended on ${longDay(end, "en")}`,
  frozenUntil: (club, until) => `${club}: frozen until ${longDay(until, "en")}`,
  statuses: {
    active: "active",
    frozen: "frozen",
    upcoming: "not started",
    spent: "out of visits",
    expired: "ended",
  },
  uncharged: {
    none: "not charged, there is no membership",
    frozen: "not charged, the membership is frozen",
    spent: "not charged, the membership is out of visits",
    expired: "not charged, the membership has ended",
    upcoming: "not charged, the membership has not started",
  },
  remains: (club, left, total) => `${club}: ${left} of ${total} will be left`,
  unlimited: (club) => `${club}: unlimited, the visit is counted`,
  date: "Day",
  time: "Start",
  membership: "Membership",
  workout: "Workout",
  note: "Note",
  joins: "Visit",
  joinsText: "already marked, the workout joins it with no second charge",
  removeVisit: (day) => `Delete the visit of ${longDay(day, "en")} and give it back to the pass`,
  removeOwned: (title) => `. The workout "${title}" written with it leaves the journal`,
  removeMembership: (club, visits) =>
    `Delete the membership "${club}". Its visits (${visits}) stay in the history`,
  alreadyMarked: (day) => `The visit of ${longDay(day, "en")} is already marked`,
  commandHint: "Write it like this: /sport_visit yesterday squat 5x5 80 kg",
  notUnderstood: "Could not tell what was done. Mark the visit with /sport_visit",
  nothing: "There is no membership yet. Add one in the Gym section",
};

export const gymWordsOf = (locale: string): Words => (locale === "en" ? EN : RU);
