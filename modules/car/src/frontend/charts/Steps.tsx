const STEPS = 10;

/** a share told in ten steps, such as how much of a tank is left */
export function Steps({ share, label }: { share: number; label: string }) {
  const lit = Math.round(Math.min(Math.max(share, 0), 1) * STEPS);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={STEPS}
      aria-valuenow={lit}
      className="flex h-8 items-end gap-0.5"
    >
      {Array.from({ length: STEPS }, (_, index) => (
        <span
          key={index}
          className={`h-3 flex-1 rounded-[3px] ${index < lit ? "bg-primary" : "bg-track"}`}
        />
      ))}
    </div>
  );
}
