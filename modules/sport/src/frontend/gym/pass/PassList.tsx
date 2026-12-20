import { cn } from "@mosaic/ui/lib/utils";
import type { Overview } from "../../../shared/gym/contract.ts";
import { GymOffer } from "../GymOffer.tsx";
import { PassCard } from "./PassCard.tsx";

/** the memberships in use, the one that runs out first stands first */
export function PassList({
  overview,
  onAdd,
  onEdit,
  onFreeze,
}: {
  overview: Overview;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onFreeze: (id: string) => void;
}) {
  const { current, noticeDays, lowVisits } = overview;
  if (current.length === 0) return <GymOffer onAdd={onAdd} />;
  return (
    <div className={cn("grid gap-4", current.length > 1 && "lg:grid-cols-2")}>
      {current.map((membership) => (
        <PassCard
          key={membership.id}
          membership={membership}
          noticeDays={noticeDays}
          lowVisits={lowVisits}
          onEdit={() => onEdit(membership.id)}
          onFreeze={() => onFreeze(membership.id)}
        />
      ))}
    </div>
  );
}
