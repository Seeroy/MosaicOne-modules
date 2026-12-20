import { clipLine, type LinkableKind, type LinkableRecord, utcToLocal, uuidsOf } from "@mosaic/sdk";
import { formatDuration } from "../duration.ts";
import type { EntriesStore, Entry } from "./entries-store.ts";
import { ENTRY, PROJECT } from "./module.ts";
import type { Project, ProjectsStore } from "./projects-store.ts";
import { minutesBetween, toMinute } from "./time.ts";
import { titleOf, words } from "./words.ts";

const TITLE = 120;

const holds = (query: string, ...texts: string[]): boolean => {
  const text = texts.join(" ").toLocaleLowerCase();
  return query
    .toLocaleLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

function entryRecord(
  entry: Entry,
  { locale, timeZone }: { locale: string; timeZone: string },
): LinkableRecord {
  const start = utcToLocal(entry.startedAt, timeZone);
  const day = `${start.slice(8, 10)}.${start.slice(5, 7)}.${start.slice(0, 4)}`;
  const minutes = minutesBetween(entry.startedAt, entry.endedAt ?? toMinute(new Date()));
  return {
    id: entry.id,
    title: clipLine(titleOf(entry, words(locale).work), TITLE),
    subtitle: [day, formatDuration(minutes, locale), entry.project ? entry.note : ""]
      .filter(Boolean)
      .map((part) => clipLine(part, TITLE))
      .join(" · "),
  };
}

function linkableEntries(entries: EntriesStore): LinkableKind {
  return {
    entity: ENTRY,
    title: { ru: "Запись о работе", en: "Work entry" },
    icon: "clock",
    resolve: async ({ userId, ids, ...owner }) =>
      (await entries.byIds(userId, uuidsOf(ids))).map((entry) => entryRecord(entry, owner)),
    // the newest first
    search: async ({ userId, query, limit, ...owner }) =>
      (await entries.all(userId))
        .toReversed()
        .filter((entry) => {
          const { title, subtitle } = entryRecord(entry, owner);
          return holds(query, title, subtitle ?? "", entry.note, ...entry.tags);
        })
        .slice(0, limit)
        .map((entry) => entryRecord(entry, owner)),
  };
}

const projectRecord = (project: Project): LinkableRecord => ({
  id: project.id,
  title: project.name,
  muted: project.archived,
});

function linkableProjects(projects: ProjectsStore): LinkableKind {
  return {
    entity: PROJECT,
    title: { ru: "Проект работы", en: "Work project" },
    icon: "folder",
    resolve: async ({ userId, ids }) => {
      const wanted = new Set(uuidsOf(ids));
      return (await projects.list(userId))
        .filter((project) => wanted.has(project.id))
        .map(projectRecord);
    },
    search: async ({ userId, query, limit }) =>
      (await projects.list(userId))
        .filter((project) => holds(query, project.name))
        .slice(0, limit)
        .map(projectRecord),
  };
}

/** Entries and projects the owner may link to records of any module */
export const linkableWork = (entries: EntriesStore, projects: ProjectsStore): LinkableKind[] => [
  linkableEntries(entries),
  linkableProjects(projects),
];
