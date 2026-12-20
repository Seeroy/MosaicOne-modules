import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { PlugsConnected, Trash } from "@phosphor-icons/react";
import type { Schedule } from "../../shared/contract.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { SectionCard } from "../common/SectionCard.tsx";

/** the packages that push lessons here */
export function SourcesCard({ sources }: { sources: Schedule["sources"] }) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useStudyAction();
  const when = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  return (
    <SectionCard icon={PlugsConnected} title={t("sources.title")}>
      <ul className="flex flex-col gap-2">
        {sources.map((source) => {
          const remove = t("sources.remove", { label: source.label });
          return (
            <li key={source.id} className="flex items-center gap-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{source.label}</span>
                <span className="text-meta font-mono text-xs">
                  {t("sources.meta", {
                    n: source.lessons,
                    when: when.format(new Date(source.syncedAt)),
                  })}
                </span>
              </span>
              <Tooltip content={remove}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={remove}
                  disabled={busy}
                  onClick={() => void act("study.remove_source", { source: source.id })}
                >
                  <Trash />
                </Button>
              </Tooltip>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
