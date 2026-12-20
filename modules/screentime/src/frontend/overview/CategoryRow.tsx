import { useLocale } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import type { ShareView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { ChangeNote } from "../common/ChangeNote.tsx";
import { Dot } from "../common/Dot.tsx";
import type { Series } from "../common/series.ts";

export function CategoryRow({ share, series }: { share: ShareView; series: Series }) {
  const locale = useLocale();
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-[13px]">
        <Dot fill={series.fill} />
        <span className="mr-auto min-w-0 truncate font-medium">{series.name}</span>
        {share.change !== null && <ChangeNote change={share.change} />}
        <span className="font-mono whitespace-nowrap">{formatMinutes(share.minutes, locale)}</span>
        <span className="text-meta w-9 text-right font-mono text-xs">
          {Math.round(share.share * 100)}%
        </span>
      </div>
      <Progress value={share.share * 100} indicatorClassName={series.fill} />
    </li>
  );
}
