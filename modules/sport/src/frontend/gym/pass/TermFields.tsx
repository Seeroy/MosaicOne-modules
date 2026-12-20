import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Field } from "../../common/Field.tsx";
import { endAfter, type MembershipDraft, TERMS } from "./membership-draft.ts";

export function TermFields({
  draft,
  onChange,
}: {
  draft: MembershipDraft;
  onChange: (patch: Partial<MembershipDraft>) => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3">
        <Field
          type="date"
          label={t("gym.fields.startsOn")}
          value={draft.startsOn}
          onChange={(startsOn) => onChange({ startsOn })}
          className="min-w-36"
        />
        <Field
          type="date"
          label={t(draft.kind === "visits" ? "gym.fields.endsOnOptional" : "gym.fields.endsOn")}
          value={draft.endsOn}
          onChange={(endsOn) => onChange({ endsOn })}
          className="min-w-36"
        />
      </div>
      <div role="group" aria-label={t("gym.fields.term")} className="flex flex-wrap gap-1.5">
        {TERMS.map((months) => (
          <Button
            key={months}
            size="sm"
            variant="outline"
            disabled={draft.startsOn === ""}
            aria-pressed={draft.endsOn === endAfter(draft.startsOn || "2000-01-01", months)}
            className="aria-pressed:bg-accent-soft aria-pressed:text-accent-text"
            onClick={() => onChange({ endsOn: endAfter(draft.startsOn, months) })}
          >
            {t(`gym.term.m${months}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
