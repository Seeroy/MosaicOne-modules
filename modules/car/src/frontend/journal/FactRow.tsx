export interface Fact {
  label: string;
  value: string;
}

/** a name on the left and what it is on the right */
export function FactRow({ label, value }: Fact) {
  return (
    <div className="flex min-h-12 items-baseline justify-between gap-4 px-4 py-3">
      <span className="text-muted-foreground shrink-0 text-sm">{label}</span>
      <span className="min-w-0 text-right text-[15px] font-medium break-words tabular-nums">
        {value}
      </span>
    </div>
  );
}
