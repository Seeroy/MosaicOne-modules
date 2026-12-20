import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useImports } from "../api/use-finance.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { shortDay } from "../common/format.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";

export function ImportHistory({ open }: { open: boolean }) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useFinanceAction();
  const history = useImports(open);
  if (history.isError) {
    return <LoadFailure error={history.error} onRetry={() => void history.refetch()} />;
  }
  const items = history.data?.imports ?? [];
  if (items.length === 0) return null;
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-muted-foreground text-sm font-medium">{t("import.history")}</h3>
      <ul className="divide-border flex flex-col divide-y divide-dashed">
        {items.map((item) => (
          <li key={item.id} className="flex min-h-11 items-center gap-2 py-1">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm">{item.fileName}</span>
              <span className="text-muted-foreground text-xs">
                {[
                  shortDay(item.day, locale),
                  item.accountName,
                  item.status === "applied"
                    ? t("import.added", { n: item.added })
                    : t("import.reverted"),
                ].join(" · ")}
              </span>
            </span>
            {item.status === "applied" && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => void act("finance.revert_import", { importId: item.id })}
              >
                <ArrowCounterClockwise aria-hidden="true" />
                {t("import.revert")}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
