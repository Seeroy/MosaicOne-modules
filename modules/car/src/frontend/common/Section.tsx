import { Card } from "@mosaic/ui/components/ui/card";
import { cn } from "@mosaic/ui/lib/utils";
import type { ReactNode } from "react";

/** a part of a screen: its heading over the surface and whatever belongs to it on the right */
export function Section({
  title,
  action,
  children,
  bare = false,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  /** the children bring surfaces of their own */
  bare?: boolean;
  className?: string;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-2.5", className)}>
      <div className="flex min-h-8 flex-wrap items-center gap-x-3 px-1">
        <h2 className="min-w-0 flex-1 text-[19px] leading-snug font-semibold tracking-tight">
          {title}
        </h2>
        {action}
      </div>
      {bare ? children : <Card className="min-w-0 flex-1 gap-3 p-4 sm:p-5">{children}</Card>}
    </section>
  );
}
