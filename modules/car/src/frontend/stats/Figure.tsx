/** one of the figures under a total: large, with what it is below */
export function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse px-3 first:pl-0 last:pr-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="truncate text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
