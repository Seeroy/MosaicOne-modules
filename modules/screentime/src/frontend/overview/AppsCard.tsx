import { useT } from "@mosaic/sdk/frontend";
import { SquaresFour } from "@phosphor-icons/react";
import type { Overview } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { AppRow } from "./AppRow.tsx";

export function AppsCard({ found }: { found: Overview }) {
  const t = useT();
  const longest = found.apps[0]?.minutes ?? 0;
  const more = found.appCount - found.apps.length;
  return (
    <SectionCard icon={SquaresFour} title={t("apps.title")} meta={String(found.appCount)}>
      {found.apps.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">{t("apps.none")}</p>
      ) : (
        <ul className="divide-border flex flex-col divide-y">
          {found.apps.map((app) => (
            <AppRow
              key={`${app.kind} ${app.key}`}
              app={app}
              longest={longest}
              categories={found.categories}
            />
          ))}
        </ul>
      )}
      {more > 0 && <p className="text-meta text-xs">{t("apps.more", { n: more })}</p>}
    </SectionCard>
  );
}
