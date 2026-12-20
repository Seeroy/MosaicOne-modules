import type { SearchHit, SearchProvider } from "@mosaic/sdk";
import { holds, nameKey } from "../shared/names.ts";
import type { Services } from "./services.ts";

/** subjects, labs and homework in the palette, `/api/search` and the assistant's `search` */
export function studySearch(services: Services): SearchProvider {
  return {
    id: "tasks",
    title: "Учёба",
    search: async ({ userId, query, limit }) => {
      if (nameKey(query) === "") return [];
      const [subjects, labs, homework] = await Promise.all([
        services.subjects.list(userId),
        services.labs.list(userId),
        services.homework.list(userId),
      ]);
      const nameOf = (id: string): string => subjects.find((item) => item.id === id)?.name ?? "";
      const hits: SearchHit[] = [
        ...subjects
          .filter((subject) => holds(`${subject.name} ${subject.teacher}`, query))
          .map((subject) => ({
            id: subject.id,
            title: subject.name,
            snippet: subject.teacher,
            path: `/m/study/subjects/${subject.id}`,
          })),
        ...labs
          .filter((lab) => holds(`${lab.title} ${nameOf(lab.subjectId)}`, query))
          .map((lab) => ({
            id: lab.id,
            title: lab.title,
            snippet: nameOf(lab.subjectId),
            path: `/m/study/${lab.id}`,
          })),
        ...homework
          .filter((item) => holds(`${item.text} ${nameOf(item.subjectId)}`, query))
          .toReversed()
          .map((item) => ({
            id: item.id,
            title: item.text,
            snippet: nameOf(item.subjectId),
            path: `/m/study/${item.id}`,
          })),
      ];
      return hits.slice(0, limit);
    },
  };
}
