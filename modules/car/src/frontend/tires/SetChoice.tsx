import { useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { CheckCircle, Circle, Plus } from "@phosphor-icons/react";
import type { Season } from "../../shared/kinds.ts";
import { SEASON_ICONS } from "./season-icons.ts";

export interface SetOption {
  id: string | null;
  title: string;
  note: string;
  season: Season | null;
}

/** which set goes on: one of those in storage, or a new one */
export function SetChoice({
  options,
  value,
  onChange,
}: {
  options: readonly SetOption[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const t = useT();
  return (
    <ListCard>
      {options.map((option) => {
        const on = option.id === value;
        const Mark = on ? CheckCircle : Circle;
        return (
          <ListRow
            key={option.id ?? "new"}
            lead={<IconTile icon={option.season ? SEASON_ICONS[option.season] : Plus} tone={3} />}
            title={option.title}
            note={option.note}
            end={
              <>
                <Mark
                  weight={on ? "fill" : "regular"}
                  className={`size-6 ${on ? "text-accent-text" : "text-meta"}`}
                  aria-hidden="true"
                />
                {on && <span className="sr-only">{t("tires.chosen")}</span>}
              </>
            }
            onClick={() => onChange(option.id)}
          />
        );
      })}
    </ListCard>
  );
}
