import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Stop } from "@phosphor-icons/react";
import type { Entry } from "./work-api.ts";

const clock = (minutes: number): string =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

export function RunningTimer({
  entry,
  minutes,
  today,
  busy,
  onOpen,
  onStop,
}: {
  entry: Entry;
  /** the length so far, counted up by the card */
  minutes: number;
  today: string;
  busy: boolean;
  onOpen: () => void;
  onStop: () => void;
}) {
  const t = useT();
  const [day = "", time = ""] = entry.start.split("T");
  const since = day === today ? time : `${day.slice(8)}.${day.slice(5, 7)} ${time}`;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <p
          role="timer"
          className="font-mono text-[42px] leading-none font-semibold whitespace-nowrap tabular-nums"
        >
          {clock(minutes)}
        </p>
        <button
          type="button"
          onClick={onOpen}
          className="focus-visible:ring-ring rounded-small min-w-0 text-left outline-none focus-visible:ring-2"
        >
          <span className="block truncate text-[15px] font-medium">
            {entry.project ?? t("noProject")}
          </span>
          <span className="text-muted-foreground block truncate text-[13px]">
            {[t("timer.since", { time: since }), entry.note].filter(Boolean).join(" · ")}
          </span>
        </button>
      </div>
      <Button variant="primary" size="lg" disabled={busy} onClick={onStop}>
        <Stop weight="fill" aria-hidden="true" />
        {t("timer.stop")}
      </Button>
    </div>
  );
}
