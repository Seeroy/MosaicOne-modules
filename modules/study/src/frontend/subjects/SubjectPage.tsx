import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowLeft, PencilSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useSubjectDetail } from "../api/use-study.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { ItemWindow } from "../items/ItemWindow.tsx";
import { SubjectDialog } from "./SubjectDialog.tsx";
import { SubjectSections } from "./SubjectSections.tsx";

export function SubjectPage({ id }: { id: string }) {
  const t = useT();
  const navigate = useNavigate();
  const detail = useSubjectDetail(id);
  const [editing, setEditing] = useState(false);
  const [opened, setOpened] = useState<string>();
  const data = detail.data;

  return (
    <Page>
      <div className="flex flex-col gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 w-fit"
          onClick={() => navigate("/m/study/subjects")}
        >
          <ArrowLeft aria-hidden="true" />
          {t("subjects.title")}
        </Button>
        {data && (
          <PageHeader
            title={data.subject.name}
            subtitle={data.subject.teacher || t("subject.noTeacher")}
            actions={
              <Button variant="outline" onClick={() => setEditing(true)}>
                <PencilSimple aria-hidden="true" />
                {t("subject.edit")}
              </Button>
            }
          />
        )}
      </div>
      {detail.isError && !data && (
        <LoadFailure error={detail.error} onRetry={() => void detail.refetch()} />
      )}
      {!data && !detail.isError && <Skeleton label={t("loading")} />}
      {data && <SubjectSections detail={data} onOpen={setOpened} />}
      {data && editing && (
        <SubjectDialog
          open
          subject={data.subject}
          others={data.others}
          onClose={() => setEditing(false)}
        />
      )}
      <ItemWindow id={opened} onClose={() => setOpened(undefined)} />
    </Page>
  );
}
