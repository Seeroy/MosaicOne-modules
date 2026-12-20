import { type ScreenProps, useLastOpened, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus, Ticket } from "@phosphor-icons/react";
import { useState } from "react";
import { VISITS_PAGE } from "../../shared/gym/limits.ts";
import { useOverview } from "./api/use-gym.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { FreezeDialog } from "./pass/FreezeDialog.tsx";
import { type OpenedMembership, MembershipWindow } from "./pass/MembershipWindow.tsx";
import { PassList } from "./pass/PassList.tsx";
import { PastPasses } from "./pass/PastPasses.tsx";
import { GymOffer } from "./GymOffer.tsx";
import { DayTiles } from "./visits/DayTiles.tsx";
import { VisitHistory } from "./visits/VisitHistory.tsx";
import { type OpenedVisit, VisitWindow } from "./visits/VisitWindow.tsx";

const MEMBERSHIP_PATH = "/gym/memberships";

/** The screen at `/m/sport/gym`; `.../visits/<id>` opens a visit over it, `.../memberships/<id>` a pass */
export function GymScreen({ path, params }: Partial<ScreenProps>) {
  const t = useT();
  const [shown, setShown] = useState(VISITS_PAGE);
  const overview = useOverview(shown);
  const id = params?.["id"];
  const onPass = path?.startsWith(MEMBERSHIP_PATH) === true;
  const visit = useLinkedItem("/m/sport/gym/visits", onPass ? undefined : id);
  const pass = useLinkedItem("/m/sport/gym/memberships", onPass ? id : undefined);
  const [marking, setMarking] = useState(false);
  const [buying, setBuying] = useState(false);
  const [freezing, setFreezing] = useState<string | null>(null);
  const frozen = useLastOpened(freezing);
  const data = overview.data;
  // with no membership and no visit the section only offers to add one
  const unused =
    data !== undefined &&
    data.current.length === 0 &&
    data.past.length === 0 &&
    data.history.length === 0;

  const openedVisit: OpenedVisit | null = marking
    ? { kind: "new" }
    : visit.id === undefined
      ? null
      : { kind: "saved", id: visit.id };
  const openedPass: OpenedMembership | null = buying
    ? { kind: "new" }
    : pass.id === undefined
      ? null
      : { kind: "saved", id: pass.id };
  const memberships = data ? [...data.current, ...data.past] : [];
  const underFreeze = memberships.find((item) => item.id === frozen?.value);

  return (
    <Page>
      <PageHeader
        title={t("gym.screen.title")}
        subtitle={t("gym.screen.subtitle")}
        actions={
          !unused && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={!data} onClick={() => setBuying(true)}>
                <Ticket weight="duotone" aria-hidden="true" />
                {t("gym.pass.add")}
              </Button>
              <Button variant="primary" disabled={!data} onClick={() => setMarking(true)}>
                <Plus weight="bold" aria-hidden="true" />
                {t("gym.visit.add")}
              </Button>
            </div>
          )
        }
      />
      {overview.isError && !data && (
        <LoadFailure
          error={overview.error}
          back="/m/sport/gym"
          onRetry={() => void overview.refetch()}
        />
      )}
      {!data && !overview.isError && <Skeleton label={t("loading")} />}
      {unused && <GymOffer onAdd={() => setBuying(true)} />}
      {data && !unused && (
        <>
          <PassList
            overview={data}
            onAdd={() => setBuying(true)}
            onEdit={pass.open}
            onFreeze={setFreezing}
          />
          <DayTiles days={data.days} today={data.today} onOpen={visit.open} />
          <VisitHistory
            overview={data}
            loadingMore={overview.isPlaceholderData}
            onOpen={visit.open}
            onMore={() => setShown(shown + VISITS_PAGE)}
          />
          <PastPasses memberships={data.past} onOpen={pass.open} />
        </>
      )}
      {data && (
        <>
          <VisitWindow
            opened={openedVisit}
            overview={data}
            onClose={() => (marking ? setMarking(false) : visit.close())}
          />
          <MembershipWindow
            opened={openedPass}
            memberships={memberships}
            today={data.today}
            onClose={() => (buying ? setBuying(false) : pass.close())}
          />
          {frozen && underFreeze && (
            <FreezeDialog
              key={frozen.opening}
              open={freezing !== null}
              membership={underFreeze}
              today={data.today}
              onClose={() => setFreezing(null)}
            />
          )}
        </>
      )}
    </Page>
  );
}
