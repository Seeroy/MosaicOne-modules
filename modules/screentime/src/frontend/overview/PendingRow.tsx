import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import {
  ArrowClockwise,
  CheckCircle,
  CircleNotch,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import type { ScreenshotView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { useSend } from "../api/use-send.ts";
import { dayShort } from "../common/dates.ts";

export function PendingRow({ shot, onReview }: { shot: ScreenshotView; onReview: () => void }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const { send, busy } = useSend();
  const failure =
    shot.status === "failed" ? shot.error : shot.stale ? "SCREENTIME_READ_FAILED" : null;
  const reading = !failure && shot.status !== "ready";
  const Mark = failure ? WarningCircle : reading ? CircleNotch : CheckCircle;
  const tone = failure ? "text-danger" : reading ? "text-muted-foreground" : "text-success";
  const found = shot.reports
    .map((report) => {
      const listed = report.items.reduce((total, item) => total + item.minutes, 0);
      const total = Math.max(report.totalMinutes ?? 0, listed);
      return `${dayShort(report.date, locale)}, ${t(`devices.${report.device}`)}, ${formatMinutes(total, locale)}`;
    })
    .join("; ");
  const title = failure
    ? t(`errors.${failure}.title`)
    : reading
      ? t("pending.reading")
      : t("pending.ready");
  const detail = failure
    ? `${t(`errors.${failure}.explanation`)}. ${t(`errors.${failure}.action`)}`
    : reading
      ? t("pending.readingText")
      : found;
  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5" aria-live="polite">
      <Mark
        weight="duotone"
        className={`size-5 shrink-0 ${tone} ${reading ? "animate-spin motion-reduce:animate-none" : ""}`}
        aria-hidden="true"
      />
      <div className="flex min-w-48 flex-1 flex-col gap-0.5">
        <p className="text-[13px] font-medium">{title}</p>
        <p className="text-muted-foreground text-xs">{detail}</p>
      </div>
      <div className="flex items-center gap-1">
        {failure === "SCREENTIME_NO_VISION" && (
          <Button variant="ghost" size="sm" onClick={() => navigate("/settings/ai")}>
            {t("pending.settings")}
          </Button>
        )}
        {failure && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() =>
              void send({ method: "POST", path: "/screenshots/retry", body: { id: shot.id } })
            }
          >
            <ArrowClockwise weight="bold" aria-hidden="true" />
            {t("pending.retry")}
          </Button>
        )}
        {!failure && !reading && (
          <Button variant="primary" size="sm" onClick={onReview}>
            {t("pending.check")}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("pending.remove")}
          disabled={busy}
          onClick={() =>
            void send({
              method: "DELETE",
              path: "/screenshots",
              query: { id: shot.id },
              done: "review.discarded",
            })
          }
        >
          <Trash aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
