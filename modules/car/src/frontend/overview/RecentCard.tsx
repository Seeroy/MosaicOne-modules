import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import type { EntryView } from "../../shared/contract.ts";
import { Section } from "../common/Section.tsx";
import { SectionLink } from "../common/SectionLink.tsx";
import { EntryRow } from "../journal/EntryRow.tsx";

export function RecentCard({
  entries,
  currency,
}: {
  entries: readonly EntryView[];
  currency: string;
}) {
  const t = useT();
  const navigate = useNavigate();
  return (
    <Section
      bare
      title={t("overview.recent")}
      action={<SectionLink label={t("journal.title")} onClick={() => navigate("/m/car/journal")} />}
    >
      <ListCard>
        {entries.map((entry) => (
          <EntryRow
            key={entry.id}
            entry={entry}
            currency={currency}
            onOpen={(id) => navigate(`/m/car/records/${id}`)}
          />
        ))}
        {entries.length === 0 && <ListRow wrap title={t("journal.emptyText")} />}
      </ListCard>
    </Section>
  );
}
