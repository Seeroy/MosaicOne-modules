import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { formatDuration } from "../duration.ts";
import type { Entry } from "./work-api.ts";

export function EntryRow({ entry, onOpen }: { entry: Entry; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  return (
    <button
      type="button"
      onClick={onOpen}
      className="hover:bg-surface-warm focus-visible:ring-ring rounded-small flex w-full items-center gap-3 px-2 py-2 max-sm:flex-wrap max-sm:gap-y-0.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset motion-reduce:transition-none"
    >
      <span className="text-muted-foreground w-24 shrink-0 font-mono text-xs tabular-nums max-sm:w-full">
        {entry.start.slice(11)} – {entry.end?.slice(11) ?? "..."}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13.5px] font-medium">
          {entry.project ?? t("noProject")}
        </span>
        {entry.note !== "" && (
          <span className="text-muted-foreground truncate text-xs">{entry.note}</span>
        )}
      </span>
      {entry.tags.map((tag) => (
        <Badge key={tag} variant="outline" className="max-sm:hidden">
          {tag}
        </Badge>
      ))}
      {entry.end === null && <Badge variant="secondary">{t("entries.running")}</Badge>}
      <span className="shrink-0 font-mono text-[13px] whitespace-nowrap tabular-nums">
        {formatDuration(entry.minutes, locale)}
      </span>
    </button>
  );
}
