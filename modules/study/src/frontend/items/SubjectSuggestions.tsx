import type { SubjectName } from "../../shared/contract.ts";

/** the subjects there are, offered while a name is typed */
export function SubjectSuggestions({
  id,
  subjects,
}: {
  id: string;
  subjects: readonly SubjectName[];
}) {
  return (
    <datalist id={id}>
      {subjects.map((subject) => (
        <option key={subject.id} value={subject.name} />
      ))}
    </datalist>
  );
}
