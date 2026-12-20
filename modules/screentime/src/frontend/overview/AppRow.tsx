import { useLocale } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { AppWindow, Globe } from "@phosphor-icons/react";
import type { AppView, CategoryView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { UNSORTED } from "../../shared/kinds.ts";
import { useSeries } from "../common/series.ts";
import { CategoryPicker } from "../common/CategoryPicker.tsx";

export function AppRow({
  app,
  longest,
  categories,
}: {
  app: AppView;
  longest: number;
  categories: readonly CategoryView[];
}) {
  const locale = useLocale();
  const series = useSeries(categories)(app.categoryId ?? UNSORTED);
  const Mark = app.kind === "site" ? Globe : AppWindow;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5">
      <Mark weight="duotone" className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
      <div className="flex min-w-32 flex-1 flex-col gap-1">
        <div className="flex items-baseline gap-2 text-[13px]">
          <span className="mr-auto min-w-0 truncate font-medium">{app.name}</span>
          <span className="font-mono whitespace-nowrap">{formatMinutes(app.minutes, locale)}</span>
        </div>
        <Progress value={app.minutes} max={Math.max(longest, 1)} indicatorClassName={series.fill} />
      </div>
      <CategoryPicker app={app.name} categoryId={app.categoryId} categories={categories} />
    </li>
  );
}
