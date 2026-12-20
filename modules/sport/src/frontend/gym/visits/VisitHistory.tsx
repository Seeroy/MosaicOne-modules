import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ChartLine, ClockCounterClockwise } from "@phosphor-icons/react";
import type { Overview } from "../../../shared/gym/contract.ts";
import { visitsText } from "../../../shared/gym/format.ts";
import { SectionCard } from "../../common/SectionCard.tsx";
import { VisitRow } from "./VisitRow.tsx";

export function VisitHistory({
  overview,
  loadingMore,
  onOpen,
  onMore,
}: {
  overview: Overview;
  loadingMore: boolean;
  onOpen: (id: string) => void;
  onMore: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const { history, counts, more } = overview;
  return (
    <SectionCard
      icon={ClockCounterClockwise}
      title={t("gym.history.title")}
      meta={t("gym.history.counts", {
        week: visitsText(counts.week, locale),
        month: visitsText(counts.month, locale),
      })}
      actions={
        <Button variant="ghost" size="sm" onClick={() => navigate("/m/sport/progress")}>
          <ChartLine weight="duotone" aria-hidden="true" />
          {t("gym.history.progress")}
        </Button>
      }
    >
      {history.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">{t("gym.history.empty")}</p>
      ) : (
        <ul className="flex flex-col">
          {history.map((visit) => (
            <VisitRow key={visit.id} visit={visit} onOpen={onOpen} />
          ))}
        </ul>
      )}
      {more && (
        <Button
          variant="ghost"
          size="sm"
          className="self-center"
          loading={loadingMore}
          onClick={onMore}
        >
          {t("gym.history.more")}
        </Button>
      )}
    </SectionCard>
  );
}
