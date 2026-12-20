const BLOCK = "bg-track rounded-card animate-pulse motion-reduce:animate-none";

/** The shape of a screen while its data is on the way */
export function Skeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3">
      <div className={`${BLOCK} h-40`} />
      <div className={`${BLOCK} h-64`} />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={`${BLOCK} h-48`} />
        <div className={`${BLOCK} h-48`} />
      </div>
    </div>
  );
}
