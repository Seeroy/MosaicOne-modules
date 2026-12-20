import { useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import { Check } from "@phosphor-icons/react";
import { type Color, COLORS } from "../../shared/kinds.ts";
import { FILL } from "../common/series.ts";

export function ColorChoice({
  value,
  onChange,
}: {
  value: Color;
  onChange: (color: Color) => void;
}) {
  const t = useT();
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="mb-2 text-[13px] font-medium">{t("categories.color")}</legend>
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={t(`colors.${color}`)}
          aria-pressed={color === value}
          onClick={() => onChange(color)}
          className={cn(
            "focus-visible:ring-ring ring-offset-background rounded-control grid size-11 cursor-pointer place-items-center outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
            FILL[color],
          )}
        >
          {color === value && (
            <span className="bg-surface-solid text-foreground grid size-5 place-items-center rounded-full">
              <Check weight="bold" className="size-3" aria-hidden="true" />
            </span>
          )}
        </button>
      ))}
    </fieldset>
  );
}
