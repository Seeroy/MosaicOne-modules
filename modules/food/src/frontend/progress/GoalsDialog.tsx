import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Target } from "@phosphor-icons/react";
import { useState } from "react";
import type { Goals } from "../../shared/input.ts";
import { useSend } from "../api/use-send.ts";
import { NumberField } from "../common/NumberField.tsx";
import { ProblemNote } from "../editor/ProblemNote.tsx";
import { GOAL_NAMES, goalsForm, readGoalsForm } from "./goals-form.ts";

export function GoalsDialog({
  open,
  goals,
  onClose,
}: {
  open: boolean;
  goals: Goals;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { send, busy } = useSend();
  const [base] = useState(() => goalsForm(goals, locale));
  const [form, setForm] = useState(base);
  const read = readGoalsForm(form);
  const changed = GOAL_NAMES.some((name) => form[name] !== base[name]);
  const save = async (): Promise<void> => {
    if (!read) return;
    if (await send({ method: "PUT", path: "/goals", body: read, done: "goals.saved" })) onClose();
  };
  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      mark={
        <EditorMark>
          <Target weight="duotone" />
        </EditorMark>
      }
      label={t("goals.title")}
      dirty={changed}
      saving={busy}
      canSave={read !== null && changed}
      onSave={() => void save()}
    >
      <p className="text-muted-foreground text-[13px]">{t("goals.hint")}</p>
      <div className="grid grid-cols-2 gap-3">
        {GOAL_NAMES.map((name) => (
          <NumberField
            key={name}
            label={t(`goals.${name}`)}
            value={form[name]}
            onChange={(value) => setForm({ ...form, [name]: value })}
          />
        ))}
      </div>
      <p className="text-meta text-xs">{t("goals.bonusHint")}</p>
      {!read && <ProblemNote problem="goals" />}
    </EditorDialog>
  );
}
