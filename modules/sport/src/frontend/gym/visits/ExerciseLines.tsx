export function ExerciseLines({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {lines.map((line, index) => (
        <li key={index} className="bg-surface-warm rounded-small px-3 py-1.5 font-mono text-[13px]">
          {line}
        </li>
      ))}
    </ul>
  );
}
