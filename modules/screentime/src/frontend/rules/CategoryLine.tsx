import { useLocale, useT } from "@mosaic/sdk/frontend";
import { PencilSimple } from "@phosphor-icons/react";
import type { SettingsView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { Dot } from "../common/Dot.tsx";
import { FILL } from "../common/series.ts";

export function CategoryLine({
  category,
  rules,
  onOpen,
}: {
  category: SettingsView["categories"][number];
  rules: number;
  onOpen: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="rounded-small hover:bg-surface-warm focus-visible:ring-ring flex min-h-11 w-full cursor-pointer items-center gap-3 px-1 py-2 text-left outline-none focus-visible:ring-2"
      >
        <Dot fill={FILL[category.color]} />
        <span className="mr-auto flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-medium">{category.name}</span>
          <span className="text-meta text-xs">{t("categories.rules", { n: rules })}</span>
        </span>
        <span className="font-mono text-xs whitespace-nowrap">
          {t("categories.month", { time: formatMinutes(category.minutes, locale) })}
        </span>
        <PencilSimple
          weight="duotone"
          className="text-muted-foreground size-4"
          aria-hidden="true"
        />
      </button>
    </li>
  );
}
