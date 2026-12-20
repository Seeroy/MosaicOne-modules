const RADIUS = 44;
const LENGTH = 2 * Math.PI * RADIUS;

/** how much of something is there as a ring around its figure */
export function Ring({
  share,
  stroke,
  label,
  value,
}: {
  share: number;
  stroke: string;
  label: string;
  value: string;
}) {
  const filled = Math.min(Math.max(share, 0), 1);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(filled * 100)}
      aria-valuetext={value}
      className="relative size-28 shrink-0"
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="8" className="stroke-track" />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          className={`${stroke} transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none`}
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - filled)}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center font-mono text-xl font-semibold tabular-nums"
      >
        {value}
      </span>
    </div>
  );
}
