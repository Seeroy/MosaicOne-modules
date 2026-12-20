import type { Part } from "./use-spend-parts.ts";

/** every part by name with its value, the mark carries the colour and the text stays in ink */
export function Legend({
  parts,
  format,
}: {
  parts: readonly Part[];
  format: (value: number) => string;
}) {
  return (
    <ul className="flex flex-col gap-1.5">
      {parts.map((part) => (
        <li key={part.key} className="flex items-center gap-2 text-[13px]">
          <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${part.fill}`} />
          <span className="text-muted-foreground min-w-0 flex-1 truncate">{part.label}</span>
          <span className="font-mono tabular-nums">{format(part.value)}</span>
        </li>
      ))}
    </ul>
  );
}
