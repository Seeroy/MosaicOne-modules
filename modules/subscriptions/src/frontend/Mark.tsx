import { SERIES, SERIES_TONE, type SeriesTone, seriesTone } from "@mosaic/ui/lib/series";
import { cn } from "@mosaic/ui/lib/utils";
import type { Subscription } from "../contract.ts";
import { ICON_OF } from "./icons.ts";

const SIZES = {
  sm: "size-8 rounded-[10px] [&>svg]:size-4 text-sm",
  md: "size-11 rounded-[13px] [&>svg]:size-[22px] text-base",
  lg: "size-14 rounded-[17px] [&>svg]:size-7 text-xl",
};

type Look = Pick<Subscription, "name" | "icon" | "tone" | "logo">;

export const toneOf = (look: Pick<Look, "name" | "tone">): SeriesTone =>
  SERIES.find((tone) => tone === look.tone) ?? seriesTone(look.name);

/** the face of a subscription: its own picture, a chosen icon, or the first letter on its colour */
export function Mark({
  look,
  size = "md",
  className,
}: {
  look: Look;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const Glyph = look.icon ? ICON_OF[look.icon] : undefined;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden font-semibold uppercase",
        look.logo ? "bg-surface-warm border-border border" : "bg-(--tone)/15 text-(--tone)",
        SERIES_TONE[toneOf(look)],
        SIZES[size],
        className,
      )}
    >
      {look.logo ? (
        <img src={look.logo} alt="" className="size-full object-cover" />
      ) : Glyph ? (
        <Glyph weight="duotone" />
      ) : (
        [...look.name.trim()][0]
      )}
    </span>
  );
}
