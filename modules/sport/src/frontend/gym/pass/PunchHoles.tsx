import { useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import { Check } from "@phosphor-icons/react";

/** A pack of visits drawn as the holes of a ticket: punched ones are spent, amber ones wait */
export function PunchHoles({ total, used }: { total: number; used: number }) {
  const t = useT();
  return (
    <div
      role="img"
      aria-label={t("gym.pass.punched", { used, total })}
      className="flex flex-wrap gap-1.5"
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            "grid size-6 place-items-center rounded-full border",
            index < used
              ? "bg-track text-meta border-transparent"
              : "bg-accent-soft border-primary border-dashed",
          )}
        >
          {index < used && <Check weight="bold" className="size-3" aria-hidden="true" />}
        </span>
      ))}
    </div>
  );
}
