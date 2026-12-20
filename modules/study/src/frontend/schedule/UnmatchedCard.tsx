import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Plus, Question } from "@phosphor-icons/react";
import { MAX_NAME } from "../../shared/limits.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { SectionCard } from "../common/SectionCard.tsx";

const SHOWN = 12;

/** events of the chosen calendar no subject claims: one press makes the subject */
export function UnmatchedCard({ titles }: { titles: readonly string[] }) {
  const t = useT();
  const { act, busy } = useStudyAction();
  return (
    <SectionCard icon={Question} title={t("unmatched.title")} meta={titles.length}>
      <p className="text-muted-foreground text-[13px]">{t("unmatched.text")}</p>
      <ul className="flex flex-wrap gap-2">
        {titles.slice(0, SHOWN).map((title) => (
          <li key={title} className="min-w-0">
            <Button
              variant="outline"
              size="sm"
              className="max-w-72"
              disabled={busy}
              aria-label={t("unmatched.add", { title })}
              onClick={() => void act("study.save_subject", { name: title.slice(0, MAX_NAME) })}
            >
              <Plus weight="bold" aria-hidden="true" />
              <span className="truncate">{title}</span>
            </Button>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
