import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Lightbulb } from "@phosphor-icons/react";
import { usePatterns } from "../api/use-sleep.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { FindingCard } from "./FindingCard.tsx";
import { WaitingCard } from "./WaitingCard.tsx";

export function PatternsScreen() {
  const t = useT();
  const navigate = useNavigate();
  const patterns = usePatterns();
  const data = patterns.data;
  return (
    <Page>
      <PageHeader title={t("patterns.title")} subtitle={t("patterns.subtitle")} />
      {patterns.isError && !data && (
        <LoadFailure error={patterns.error} onRetry={() => void patterns.refetch()} />
      )}
      {!data && !patterns.isError && <Skeleton label={t("loading")} />}
      {data && data.nights === 0 && (
        <EmptyNote
          icon={Lightbulb}
          title={t("patterns.empty")}
          text={t("patterns.emptyText")}
          action={
            <Button variant="outline" onClick={() => navigate("/m/sleep")}>
              {t("back")}
            </Button>
          }
        />
      )}
      {data && data.nights > 0 && (
        <>
          <p className="text-muted-foreground text-[13px]">
            {t("patterns.caveat", { n: data.nights })}
          </p>
          {data.findings.length > 0 && (
            <div className="grid items-start gap-6 lg:grid-cols-2">
              {data.findings.map((finding) => (
                <FindingCard key={finding.factor} finding={finding} />
              ))}
            </div>
          )}
          {data.waiting.length > 0 && <WaitingCard waiting={data.waiting} />}
          {data.unavailable.length > 0 && (
            <p className="text-muted-foreground text-xs">
              {t("patterns.without", {
                sources: data.unavailable.map((key) => t(`outside.${key}`)).join(", "),
              })}
            </p>
          )}
        </>
      )}
    </Page>
  );
}
