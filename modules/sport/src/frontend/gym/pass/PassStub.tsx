import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Play, Snowflake } from "@phosphor-icons/react";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { useSportAction } from "../../api/use-sport-action.ts";

/** The part of the ticket that tears off: freezing and thawing */
export function PassStub({
  membership,
  onFreeze,
}: {
  membership: MembershipView;
  onFreeze: () => void;
}) {
  const t = useT();
  const { act, busy } = useSportAction();
  const { freeze, id, status } = membership;
  return (
    <div className="border-border-strong relative border-t border-dashed px-4 py-3">
      <span
        aria-hidden="true"
        className="bg-background border-border absolute top-0 -left-2.5 size-5 -translate-y-1/2 rounded-full border"
      />
      <span
        aria-hidden="true"
        className="bg-background border-border absolute top-0 -right-2.5 size-5 -translate-y-1/2 rounded-full border"
      />
      <div className="flex flex-wrap items-center gap-2">
        {freeze ? (
          <Button
            size="sm"
            variant="outline"
            loading={busy}
            onClick={() => void act("sport.unfreeze_membership", { id })}
          >
            <Play weight="duotone" aria-hidden="true" />
            {status === "frozen" ? t("gym.freeze.end") : t("gym.freeze.cancel")}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={onFreeze}>
            <Snowflake weight="duotone" aria-hidden="true" />
            {t("gym.freeze.open")}
          </Button>
        )}
        <p className="text-meta ml-auto font-mono text-xs">
          {t("gym.pass.used", { n: membership.used })}
        </p>
      </div>
    </div>
  );
}
