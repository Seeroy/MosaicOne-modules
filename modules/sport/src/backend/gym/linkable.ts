import { type LinkableKind, type LinkableRecord, type OwnerContext, uuidsOf } from "@mosaic/sdk";
import type { Visit } from "../../domain/gym/model.ts";
import { type Held, isCurrent } from "../../domain/gym/state.ts";
import { dayText } from "../../shared/days.ts";
import { heldBy } from "./actions/held.ts";
import type { Services } from "../services.ts";
import { titleOf } from "../present.ts";
import { workoutsOf } from "./present.ts";
import { gymWordsOf, longDay } from "./words.ts";

/** how many visits back the words are looked for in */
const SEARCHED = 500;

const holds = (query: string, ...texts: string[]): boolean => {
  const text = texts.join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

function membershipRecord({ membership, state }: Held, locale: string): LinkableRecord {
  const words = gymWordsOf(locale);
  const until = state.end === null ? "" : ` · ${longDay(state.end, locale)}`;
  return {
    id: membership.id,
    title: membership.club || words.club,
    subtitle: `${words.statuses[state.status]}${until}`,
    muted: !isCurrent({ membership, state }),
  };
}

function memberships(services: Services): LinkableKind {
  const read = (who: OwnerContext) => heldBy(services, who);
  return {
    entity: "membership",
    title: { ru: "Абонемент", en: "Membership" },
    icon: "wallet",
    resolve: async ({ ids, ...who }) => {
      const wanted = new Set(uuidsOf(ids));
      if (wanted.size === 0) return [];
      return (await read(who))
        .filter(({ membership }) => wanted.has(membership.id))
        .map((held) => membershipRecord(held, who.locale));
    },
    // the current ones first
    search: async ({ query, limit, ...who }) =>
      (await read(who))
        .filter(({ membership }) =>
          holds(query, membership.club || gymWordsOf(who.locale).club, membership.note),
        )
        .toSorted((a, b) => Number(!isCurrent(a)) - Number(!isCurrent(b)))
        .slice(0, limit)
        .map((held) => membershipRecord(held, who.locale)),
  };
}

async function visitRecords(
  services: Services,
  userId: string,
  found: readonly Visit[],
  locale: string,
): Promise<LinkableRecord[]> {
  const workouts = await workoutsOf(services, userId, found);
  return found.map((visit) => {
    const workout = workouts.find((item) => item.id === visit.workoutId);
    const day = dayText(visit.date, locale, { day: "numeric", month: "long", year: "numeric" });
    return {
      id: visit.id,
      title: `${gymWordsOf(locale).visit}, ${day}`,
      subtitle: workout ? titleOf(workout, locale) : visit.note.slice(0, 120),
    };
  });
}

function visits(services: Services): LinkableKind {
  return {
    entity: "visit",
    title: { ru: "Посещение зала", en: "Gym visit" },
    icon: "check-circle",
    resolve: async ({ userId, ids, locale }) =>
      visitRecords(services, userId, await services.visits.byIds(userId, uuidsOf(ids)), locale),
    search: async ({ userId, query, limit, locale }) => {
      const found = await services.visits.list(userId, { limit: SEARCHED });
      const records = await visitRecords(services, userId, found, locale);
      return records
        .filter((record, index) => {
          const visit = found[index];
          return holds(
            query,
            record.title,
            record.subtitle ?? "",
            visit?.date ?? "",
            visit?.note ?? "",
          );
        })
        .slice(0, limit);
    },
  };
}

/** Memberships and visits the owner may link to records of any module */
export const linkableGym = (services: Services): LinkableKind[] => [
  memberships(services),
  visits(services),
];
