const BLOCK = "bg-track rounded-card animate-pulse motion-reduce:animate-none";

/** The shape of the screen while its numbers are on the way */
export function WorkSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-6">
      <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
        <div className={`${BLOCK} h-44`} />
        <div className={`${BLOCK} h-44`} />
      </div>
      <div className={`${BLOCK} h-10 w-64`} />
      <div className={`${BLOCK} h-64`} />
    </div>
  );
}
