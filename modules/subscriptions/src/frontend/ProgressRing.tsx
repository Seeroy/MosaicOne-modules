import { cn } from "@mosaic/ui/lib/utils";
import type { ReactNode } from "react";

const R = 21;
const LENGTH = 2 * Math.PI * R;

/** a ring around a face that fills as the charge comes near; it turns red when the day has passed */
export function ProgressRing({
  progress,
  late,
  children,
}: {
  progress: number;
  late: boolean;
  children: ReactNode;
}) {
  return (
    <span className="relative grid size-12 shrink-0 place-items-center">
      <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle cx="24" cy="24" r={R} fill="none" strokeWidth="2.5" className="stroke-track" />
        <circle
          cx="24"
          cy="24"
          r={R}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(progress, 0.02) * LENGTH} ${LENGTH}`}
          className={cn(late ? "stroke-danger" : "stroke-accent")}
        />
      </svg>
      {children}
    </span>
  );
}
