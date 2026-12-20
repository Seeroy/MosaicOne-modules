import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { X } from "@phosphor-icons/react";
import type { CategoryView, RuleView } from "../../shared/contract.ts";
import { useSend } from "../api/use-send.ts";
import { Dot } from "../common/Dot.tsx";
import { useSeries } from "../common/series.ts";

export function RuleLine({
  rule,
  categories,
}: {
  rule: RuleView;
  categories: readonly CategoryView[];
}) {
  const t = useT();
  const { send, busy } = useSend();
  const series = useSeries(categories)(rule.categoryId);
  return (
    <li className="flex items-center gap-3 py-1.5">
      <Dot fill={series.fill} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] font-medium">{rule.pattern}</span>
        <span className="text-meta text-xs">
          {t(`rule.reads.${rule.match}`)} · {series.name}
        </span>
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("rule.remove", { name: rule.pattern })}
        disabled={busy}
        onClick={() =>
          void send({
            method: "DELETE",
            path: "/rule",
            query: { id: rule.id },
            done: "rule.removed",
          })
        }
      >
        <X aria-hidden="true" />
      </Button>
    </li>
  );
}
