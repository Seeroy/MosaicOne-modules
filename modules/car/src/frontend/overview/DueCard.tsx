import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListChecks } from "@phosphor-icons/react";
import type { OverviewData } from "../../shared/screens-contract.ts";
import { ReminderLine } from "../common/ReminderLine.tsx";
import { Section } from "../common/Section.tsx";
import { SectionLink } from "../common/SectionLink.tsx";

export function DueCard({ data }: { data: OverviewData }) {
  const t = useT();
  const navigate = useNavigate();
  const all = () => navigate("/m/car/service");
  return (
    <Section
      bare
      title={t("overview.due")}
      action={<SectionLink label={t("overview.all", { n: data.reminderCount })} onClick={all} />}
    >
      <ListCard className="flex-1">
        {data.due.map((reminder) => (
          <ReminderLine
            key={reminder.id}
            reminder={reminder}
            onOpen={(id) => navigate(`/m/car/service/${id}`)}
          />
        ))}
        {data.due.length === 0 && (
          <ListRow
            wrap
            lead={<IconTile icon={ListChecks} tone="muted" />}
            title={t("service.empty")}
            note={t("service.emptyText")}
            onClick={all}
            chevron
          />
        )}
      </ListCard>
    </Section>
  );
}
