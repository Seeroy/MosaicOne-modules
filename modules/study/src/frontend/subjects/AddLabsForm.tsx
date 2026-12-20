import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Plus } from "@phosphor-icons/react";
import { type FormEvent, useState } from "react";
import { MAX_NAME, MAX_NEW_LABS } from "../../shared/limits.ts";
import { useStudyAction } from "../api/use-study-action.ts";

/** a number makes that many numbered labs, anything else is the title of one */
function inputOf(value: string): { count: number } | { titles: string[] } {
  const count = /^\d+$/.test(value) ? Number(value) : 0;
  return count > 0 && count <= MAX_NEW_LABS ? { count } : { titles: [value] };
}

export function AddLabsForm({ subjectId }: { subjectId: string }) {
  const t = useT();
  const { act, busy } = useStudyAction();
  const [value, setValue] = useState("");

  const add = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const input = inputOf(value.trim());
    if (await act("study.add_labs", { subject: subjectId, ...input })) setValue("");
  };

  return (
    <form onSubmit={(event) => void add(event)} className="flex gap-2">
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={MAX_NAME}
        placeholder={t("lab.new")}
        aria-label={t("lab.new")}
      />
      <Button type="submit" loading={busy} disabled={value.trim() === ""}>
        <Plus weight="bold" aria-hidden="true" />
        {t("lab.add")}
      </Button>
    </form>
  );
}
