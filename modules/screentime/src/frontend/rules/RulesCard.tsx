import { useT } from "@mosaic/sdk/frontend";
import { SearchField } from "@mosaic/ui/components/search-field";
import { FunnelSimple } from "@phosphor-icons/react";
import { useState } from "react";
import type { SettingsView } from "../../shared/contract.ts";
import { nameKey } from "../../shared/names.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { RuleAdder } from "./RuleAdder.tsx";
import { RuleLine } from "./RuleLine.tsx";

export function RulesCard({ settings }: { settings: SettingsView }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const asked = nameKey(query);
  const found = settings.rules.filter((rule) => nameKey(rule.pattern).includes(asked));
  return (
    <SectionCard icon={FunnelSimple} title={t("rule.title")} meta={String(settings.rules.length)}>
      <p className="text-muted-foreground text-xs">{t("rule.hint")}</p>
      <RuleAdder categories={settings.categories} />
      <SearchField
        value={query}
        onChange={setQuery}
        label={t("rule.search")}
        className="flex-none"
      />
      {found.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">{t("rule.none")}</p>
      ) : (
        <ul className="divide-border flex max-h-96 flex-col divide-y overflow-y-auto">
          {found.map((rule) => (
            <RuleLine key={rule.id} rule={rule} categories={settings.categories} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
