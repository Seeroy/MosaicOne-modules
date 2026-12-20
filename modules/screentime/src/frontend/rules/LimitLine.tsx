import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Switch } from "@mosaic/ui/components/ui/switch";
import { PencilSimple } from "@phosphor-icons/react";
import type { LimitStateView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { useSend } from "../api/use-send.ts";
import { limitBody } from "./limit-body.ts";

export function LimitLine({
  limit,
  name,
  onOpen,
}: {
  limit: LimitStateView;
  name: string;
  onOpen: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { send, busy } = useSend();
  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <Switch
        checked={limit.enabled}
        disabled={busy}
        aria-label={t("limits.switch", { name })}
        onCheckedChange={(enabled) =>
          void send({ method: "PUT", path: "/limit", body: limitBody({ ...limit, enabled }) })
        }
      />
      <span className="flex min-w-40 flex-1 flex-col">
        <span className="text-[13px] font-medium">
          {name}: {formatMinutes(limit.minutes, locale)} {t(`limits.per.${limit.period}`)}
        </span>
        <span className="text-meta text-xs">{t(`limits.channel.${limit.channel}`)}</span>
      </span>
      {limit.enabled && (
        <span
          className={limit.over ? "text-danger font-mono text-xs" : "text-meta font-mono text-xs"}
        >
          {t(limit.over ? "limits.nowOver" : "limits.now", {
            used: formatMinutes(limit.used, locale),
          })}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("limits.edit", { name })}
        onClick={onOpen}
      >
        <PencilSimple weight="duotone" aria-hidden="true" />
      </Button>
    </li>
  );
}
