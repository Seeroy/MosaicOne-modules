import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { ChartLine } from "@phosphor-icons/react";
import { useTrends } from "../api/use-figures.ts";
import { ChartCard } from "../chart/ChartCard.tsx";
import { dayNumber, dayShort } from "../common/dates.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { MoversCard } from "./MoversCard.tsx";

export function TrendsScreen() {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const trends = useTrends();
  const data = trends.data;
  return (
    <Page>
      <PageHeader title={t("trends.title")} subtitle={t("trends.subtitle")} />
      {trends.isError && !data && (
        <LoadFailure error={trends.error} onRetry={() => void trends.refetch()} />
      )}
      {!data && !trends.isError && <Skeleton label={t("loading")} />}
      {data && data.rows.length === 0 && (
        <EmptyNote
          icon={ChartLine}
          title={t("trends.empty")}
          text={t("trends.emptyText")}
          action={
            <Button variant="outline" onClick={() => navigate("/m/screentime")}>
              {t("back")}
            </Button>
          }
        />
      )}
      {data && data.rows.length > 0 && (
        <>
          <ChartCard
            title={t("trends.weeks")}
            categories={data.categories}
            columns={data.weeks.map((week, index) => ({
              key: week.from,
              title: t("trends.weekFrom", { date: dayShort(week.from, locale) }),
              tick: index % 2 === 0 ? dayShort(week.from, locale) : dayNumber(week.from),
              total: week.total,
              parts: week.parts,
              latest: index === data.weeks.length - 1,
            }))}
          />
          <MoversCard trends={data} />
        </>
      )}
    </Page>
  );
}
