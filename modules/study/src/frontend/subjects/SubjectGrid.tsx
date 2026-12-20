import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { Books, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { SubjectCard } from "../../shared/contract.ts";
import { useSubjects } from "../api/use-study.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { SubjectDialog } from "./SubjectDialog.tsx";
import { SubjectTile } from "./SubjectTile.tsx";

const GRID = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

export function SubjectGrid() {
  const t = useT();
  const navigate = useNavigate();
  const subjects = useSubjects();
  const [adding, setAdding] = useState(false);
  const data = subjects.data;
  const open = (id: string): void => navigate(`/m/study/subjects/${id}`);
  const tiles = (list: readonly SubjectCard[]) => (
    <ul className={GRID}>
      {list.map((subject) => (
        <SubjectTile key={subject.id} subject={subject} onOpen={open} />
      ))}
    </ul>
  );
  const current = data?.subjects.filter((subject) => !subject.archived) ?? [];
  const archived = data?.subjects.filter((subject) => subject.archived) ?? [];
  const add = (
    <Button variant="primary" disabled={!data} onClick={() => setAdding(true)}>
      <Plus weight="bold" aria-hidden="true" />
      {t("subject.add")}
    </Button>
  );

  return (
    <Page>
      <PageHeader title={t("subjects.title")} subtitle={t("subjects.subtitle")} actions={add} />
      {subjects.isError && !data && (
        <LoadFailure error={subjects.error} onRetry={() => void subjects.refetch()} />
      )}
      {!data && !subjects.isError && <Skeleton label={t("loading")} />}
      {data && current.length === 0 && (
        <EmptyNote icon={Books} title={t("subjects.empty")} text={t("subjects.emptyText")} />
      )}
      {current.length > 0 && tiles(current)}
      {archived.length > 0 && (
        <Disclosure title={t("subjects.archived", { n: archived.length })}>
          {tiles(archived)}
        </Disclosure>
      )}
      {adding && (
        <SubjectDialog open subject={undefined} others={[]} onClose={() => setAdding(false)} />
      )}
    </Page>
  );
}
