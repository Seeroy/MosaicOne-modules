import { useLastOpened, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Gauge, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { LimitStateView, SettingsView } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { useSeries } from "../common/series.ts";
import { LimitDialog } from "./LimitDialog.tsx";
import { LimitLine } from "./LimitLine.tsx";

export function LimitSettingsCard({ settings }: { settings: SettingsView }) {
  const t = useT();
  const series = useSeries(settings.categories);
  const [editing, setEditing] = useState<LimitStateView | "new" | null>(null);
  const shown = useLastOpened(editing);
  return (
    <SectionCard
      icon={Gauge}
      title={t("limits.title")}
      actions={
        <Button variant="ghost" size="sm" onClick={() => setEditing("new")}>
          <Plus weight="bold" aria-hidden="true" />
          {t("limits.add")}
        </Button>
      }
    >
      <p className="text-muted-foreground text-xs">{t("limits.hint")}</p>
      {settings.limits.length > 0 && (
        <ul className="divide-border flex flex-col divide-y">
          {settings.limits.map((limit) => (
            <LimitLine
              key={limit.id}
              limit={limit}
              name={limit.categoryId === null ? t("limits.all") : series(limit.categoryId).name}
              onOpen={() => setEditing(limit)}
            />
          ))}
        </ul>
      )}
      {shown && (
        <LimitDialog
          key={shown.opening}
          open={editing !== null}
          limit={shown.value === "new" ? undefined : shown.value}
          categories={settings.categories}
          onClose={() => setEditing(null)}
        />
      )}
    </SectionCard>
  );
}
