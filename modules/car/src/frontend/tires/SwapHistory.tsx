import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { useRecords } from "../api/use-car.ts";
import { Section } from "../common/Section.tsx";
import { TimelineEntry } from "../journal/TimelineEntry.tsx";

const SHOWN = "20";

/** the tyre work of a car on a line of time */
export function SwapHistory({ car, currency }: { car: string; currency: string }) {
  const t = useT();
  const navigate = useNavigate();
  const entries = useRecords({ car, type: "tires", shown: SHOWN }).data?.entries ?? [];
  if (entries.length === 0) return null;
  return (
    <Section bare title={t("tires.history")} className="pt-3">
      <ol>
        {entries.map((entry) => (
          <TimelineEntry
            key={entry.id}
            entry={entry}
            currency={currency}
            consumption={undefined}
            onOpen={(id) => navigate(`/m/car/records/${id}`)}
          />
        ))}
      </ol>
    </Section>
  );
}
