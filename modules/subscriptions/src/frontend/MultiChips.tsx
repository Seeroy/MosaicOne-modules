import { cn } from "@mosaic/ui/lib/utils";
import type { Icon } from "@phosphor-icons/react";

/** pills that can be pressed together: the ones in `value` are on */
export function MultiChips<Value extends string | number>({
  options,
  value,
  onChange,
  label,
  max,
}: {
  options: ReadonlyArray<{ value: Value; label: string; icon?: Icon | undefined }>;
  value: readonly Value[];
  onChange: (next: Value[]) => void;
  label: string;
  max?: number;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(({ value: option, label: name, icon: Glyph }) => {
        const on = value.includes(option);
        return (
          <button
            key={String(option)}
            type="button"
            aria-pressed={on}
            disabled={!on && max !== undefined && value.length >= max}
            onClick={() =>
              onChange(on ? value.filter((one) => one !== option) : [...value, option])
            }
            className={cn(
              "bg-surface-warm border-border hover:bg-track focus-visible:ring-ring inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-10",
              on && "bg-foreground text-background border-foreground hover:bg-foreground",
            )}
          >
            {Glyph && <Glyph weight="duotone" className="size-4" aria-hidden="true" />}
            {name}
          </button>
        );
      })}
    </div>
  );
}
