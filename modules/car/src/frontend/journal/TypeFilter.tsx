import { useT } from "@mosaic/sdk/frontend";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { ENTRY_TYPES, type EntryType } from "../../shared/kinds.ts";
import { TYPE_ICONS } from "./type-icons.ts";

export type TypeChoice = EntryType | "all";

export function TypeFilter({
  value,
  onChange,
}: {
  value: TypeChoice;
  onChange: (value: TypeChoice) => void;
}) {
  const t = useT();
  return (
    <ChipRail<TypeChoice>
      label={t("journal.type")}
      value={value}
      onChange={(next) => next && onChange(next)}
      options={[
        { value: "all", label: t("journal.all") },
        ...ENTRY_TYPES.map((type) => ({
          value: type,
          label: t(`journal.types.${type}`),
          icon: TYPE_ICONS[type],
        })),
      ]}
    />
  );
}
