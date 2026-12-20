import { useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { useSettings } from "../api/use-figures.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { CategoriesCard } from "./CategoriesCard.tsx";
import { LimitSettingsCard } from "./LimitSettingsCard.tsx";
import { RulesCard } from "./RulesCard.tsx";
import { UnsortedCard } from "./UnsortedCard.tsx";

export function RulesScreen() {
  const t = useT();
  const settings = useSettings();
  const data = settings.data;
  return (
    <Page>
      <PageHeader title={t("rules.title")} subtitle={t("rules.subtitle")} />
      {settings.isError && !data && (
        <LoadFailure error={settings.error} onRetry={() => void settings.refetch()} />
      )}
      {!data && !settings.isError && <Skeleton label={t("loading")} />}
      {data && (
        <>
          {data.unsorted.length > 0 && <UnsortedCard settings={data} />}
          <LimitSettingsCard settings={data} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <CategoriesCard settings={data} />
            <RulesCard settings={data} />
          </div>
        </>
      )}
    </Page>
  );
}
