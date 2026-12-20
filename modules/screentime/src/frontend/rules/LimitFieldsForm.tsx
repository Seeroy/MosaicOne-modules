import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Input } from "@mosaic/ui/components/ui/input";
import { Bell, CalendarBlank, CalendarDots, Newspaper, Tag } from "@phosphor-icons/react";
import type { CategoryView } from "../../shared/contract.ts";
import type { LimitFields } from "../../shared/input.ts";

const ALL = "all";

export function LimitFieldsForm({
  form,
  time,
  badTime,
  locked,
  categories,
  onChange,
  onTime,
}: {
  form: LimitFields;
  time: string;
  badTime: boolean;
  locked: boolean;
  categories: readonly CategoryView[];
  onChange: (form: LimitFields) => void;
  onTime: (time: string) => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-4">
      <SelectField
        icon={Tag}
        aria-label={t("limits.category")}
        disabled={locked}
        value={form.categoryId ?? ALL}
        options={[
          { value: ALL, label: t("limits.all") },
          ...categories.map((category) => ({ value: category.id, label: category.name })),
        ]}
        onValueChange={(value) => onChange({ ...form, categoryId: value === ALL ? null : value })}
      />
      <Segmented
        label={t("limits.period")}
        value={form.period}
        onChange={(period) => onChange({ ...form, period })}
        options={[
          { value: "day", label: t("limits.per.day"), icon: CalendarBlank, disabled: locked },
          { value: "week", label: t("limits.per.week"), icon: CalendarDots, disabled: locked },
        ]}
      />
      <label className="flex flex-col gap-1.5 text-[13px] font-medium">
        {t("limits.threshold")}
        <Input
          value={time}
          placeholder={t("fields.totalHint")}
          aria-invalid={badTime || undefined}
          onChange={(event) => onTime(event.target.value)}
          className="w-44 font-mono"
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <Segmented
          label={t("limits.how")}
          value={form.channel}
          onChange={(channel) => onChange({ ...form, channel })}
          options={[
            { value: "notify", label: t("limits.notify"), icon: Bell },
            { value: "brief", label: t("limits.brief"), icon: Newspaper },
          ]}
        />
        <p className="text-muted-foreground text-xs">{t(`limits.channel.${form.channel}`)}</p>
      </div>
    </div>
  );
}
