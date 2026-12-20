import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Gauge, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { CategoryView, LimitView } from "../../shared/contract.ts";
import { formatMinutes, parseDuration } from "../../shared/duration.ts";
import type { LimitFields } from "../../shared/input.ts";
import { MAX_WEEK_MINUTES, MINUTES_IN_DAY } from "../../shared/limits.ts";
import { useSend } from "../api/use-send.ts";
import { limitBody } from "./limit-body.ts";
import { LimitFieldsForm } from "./LimitFieldsForm.tsx";

const NEW: LimitFields = {
  categoryId: null,
  period: "day",
  minutes: 60,
  channel: "notify",
  enabled: true,
};

export function LimitDialog({
  open,
  limit,
  categories,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  limit: LimitView | undefined;
  categories: readonly CategoryView[];
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { send, busy } = useSend();
  const [base] = useState(() => (limit ? limitBody(limit) : NEW));
  const [form, setForm] = useState(base);
  const [time, setTime] = useState(() => formatMinutes(base.minutes, locale));
  const minutes = parseDuration(time);
  const most = form.period === "day" ? MINUTES_IN_DAY : MAX_WEEK_MINUTES;
  const valid = minutes !== null && minutes >= 1 && minutes <= most;
  const next = { ...form, minutes: valid ? minutes : base.minutes };
  const changed = !valid || JSON.stringify(next) !== JSON.stringify(base);

  const save = async (): Promise<void> => {
    if (!valid) return;
    const done = await send({ method: "PUT", path: "/limit", body: next, done: "limits.saved" });
    if (done) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    const done = await send({
      method: "DELETE",
      path: "/limit",
      query: { id },
      done: "limits.removed",
    });
    if (done) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <Gauge weight="duotone" />
        </EditorMark>
      }
      label={limit ? t("limits.editTitle") : t("limits.newTitle")}
      dirty={changed}
      saving={busy}
      canSave={valid && (!limit || changed)}
      onSave={() => void save()}
      actions={
        limit && (
          <Tooltip content={t("limits.remove")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("limits.remove")}
              disabled={busy}
              onClick={() => void remove(limit.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <LimitFieldsForm
        form={form}
        time={time}
        badTime={!valid}
        // a category and a period name a limit, changing them in an old one would make a second
        locked={limit !== undefined}
        categories={categories}
        onChange={setForm}
        onTime={setTime}
      />
    </EditorDialog>
  );
}
