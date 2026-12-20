import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import {
  ArrowClockwise,
  CheckCircle,
  CircleNotch,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import { totalsOf } from "../../domain/nutrition.ts";
import type { PhotoView } from "../../shared/contract.ts";
import { dayShort, kcalText } from "../../shared/format.ts";
import { useSend } from "../api/use-send.ts";

export function PendingRow({ photo, onReview }: { photo: PhotoView; onReview: () => void }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const { send, busy } = useSend();
  const failure = photo.status === "failed" ? photo.error : photo.stale ? "FOOD_READ_FAILED" : null;
  const reading = !failure && photo.status !== "ready";
  const Mark = failure ? WarningCircle : reading ? CircleNotch : CheckCircle;
  const tone = failure ? "text-danger" : reading ? "text-muted-foreground" : "text-success";
  const meal = `${t(`meal.${photo.kind}`)}, ${dayShort(photo.date, locale)}`;
  const title = failure
    ? t(`errors.${failure}.title`)
    : reading
      ? t("pending.reading")
      : t("pending.ready");
  const detail = failure
    ? `${t(`errors.${failure}.explanation`)}. ${t(`errors.${failure}.action`)}`
    : reading
      ? meal
      : `${meal}: ${photo.items.map((item) => item.name).join(", ")}, ${kcalText(totalsOf(photo.items).kcal, t)}`;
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
        {failure === "FOOD_NO_VISION" && (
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
              void send({ method: "POST", path: "/photos/retry", body: { id: photo.id } })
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
              path: "/photos",
              query: { id: photo.id },
              done: "pending.discarded",
            })
          }
        >
          <Trash aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
