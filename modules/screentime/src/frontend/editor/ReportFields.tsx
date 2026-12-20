import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { AndroidLogo, AppleLogo, Desktop, DeviceMobile, Plus } from "@phosphor-icons/react";
import { DEVICES } from "../../shared/kinds.ts";
import { MAX_ITEMS } from "../../shared/limits.ts";
import { ItemLine } from "./ItemLine.tsx";
import { emptyRow, minutesOf, type ReportForm, type RowForm } from "./report-form.ts";

const ICONS = { mac: Desktop, iphone: AppleLogo, android: AndroidLogo, other: DeviceMobile };

/** The figures of one day of one device, as a form */
export function ReportFields({
  form,
  today,
  locked = false,
  onChange,
}: {
  form: ReportForm;
  today: string;
  /** the day and the device of an opened record cannot move */
  locked?: boolean;
  onChange: (form: ReportForm) => void;
}) {
  const t = useT();
  const set = (patch: Partial<ReportForm>): void => onChange({ ...form, ...patch });
  const setRow = (id: string, patch: Partial<RowForm>): void =>
    set({ rows: form.rows.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
  const badTotal = form.total.trim() !== "" && minutesOf(form.total) === null;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          {t("fields.date")}
          <Input
            type="date"
            value={form.date}
            max={today}
            disabled={locked}
            onChange={(event) => set({ date: event.target.value })}
            className="w-44 font-mono"
          />
        </label>
        <label className="flex min-w-36 flex-1 flex-col gap-1.5 text-[13px] font-medium">
          {t("fields.total")}
          <Input
            value={form.total}
            placeholder={t("fields.totalHint")}
            aria-invalid={badTotal || undefined}
            onChange={(event) => set({ total: event.target.value })}
            className="font-mono"
          />
        </label>
      </div>
      <Segmented
        label={t("fields.device")}
        value={form.device}
        onChange={(device) => set({ device })}
        options={DEVICES.map((value) => ({
          value,
          label: t(`devices.${value}`),
          icon: ICONS[value],
          disabled: locked && value !== form.device,
        }))}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-medium">{t("fields.apps")}</legend>
        {form.rows.map((row, index) => (
          <ItemLine
            key={row.id}
            row={row}
            number={index + 1}
            onChange={(patch) => setRow(row.id, patch)}
            onRemove={() => set({ rows: form.rows.filter((item) => item.id !== row.id) })}
          />
        ))}
        <Button
          variant="outline"
          disabled={form.rows.length >= MAX_ITEMS}
          onClick={() => set({ rows: [...form.rows, emptyRow()] })}
          className="self-start"
        >
          <Plus weight="bold" aria-hidden="true" />
          {t("fields.addApp")}
        </Button>
      </fieldset>
    </div>
  );
}
