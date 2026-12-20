import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Question } from "@phosphor-icons/react";
import type { SettingsView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { CategoryPicker } from "../common/CategoryPicker.tsx";
import { SectionCard } from "../common/SectionCard.tsx";

/** Apps of the last month no rule names: one choice each and the past is recounted */
export function UnsortedCard({ settings }: { settings: SettingsView }) {
  const t = useT();
  const locale = useLocale();
  return (
    <SectionCard
      icon={Question}
      title={t("unsorted.title")}
      meta={String(settings.unsorted.length)}
    >
      <p className="text-muted-foreground text-xs">{t("unsorted.hint")}</p>
      <ul className="divide-border flex flex-col divide-y">
        {settings.unsorted.map((app) => (
          <li key={`${app.kind} ${app.key}`} className="flex flex-wrap items-center gap-3 py-2">
            <span className="min-w-32 flex-1 truncate text-[13px] font-medium">{app.name}</span>
            <span className="font-mono text-xs whitespace-nowrap">
              {formatMinutes(app.minutes, locale)}
            </span>
            <CategoryPicker app={app.name} categoryId={null} categories={settings.categories} />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
