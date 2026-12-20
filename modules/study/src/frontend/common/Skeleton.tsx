const BLOCK = "bg-track rounded-card animate-pulse motion-reduce:animate-none";

/** The shape of a screen while its data is on the way */
export function Skeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3">
      <div className={`${BLOCK} h-10 w-56`} />
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className={`${BLOCK} h-20`} />
      ))}
    </div>
  );
}
