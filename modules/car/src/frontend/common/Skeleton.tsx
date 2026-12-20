const BLOCK = "bg-track rounded-card animate-pulse motion-reduce:animate-none";

/** The shape of a screen while its data is on the way */
export function Skeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <div className={`${BLOCK} h-24`} />
      <div className={`${BLOCK} h-64`} />
      <div className={`${BLOCK} h-48`} />
    </div>
  );
}
