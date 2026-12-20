import { useLastOpened } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { Overview } from "../../../shared/gym/contract.ts";
import { useVisit } from "../api/use-gym.ts";
import { LoadFailure } from "../../common/LoadFailure.tsx";
import { VisitDialog } from "./VisitDialog.tsx";

export type OpenedVisit = { kind: "new" } | { kind: "saved"; id: string };

/** The window over a visit of an address, or over a new one */
export function VisitWindow({
  opened,
  overview,
  onClose,
}: {
  opened: OpenedVisit | null;
  overview: Overview;
  onClose: () => void;
}) {
  const shown = useLastOpened(opened);
  const id = shown?.value.kind === "saved" ? shown.value.id : undefined;
  const found = useVisit(id);
  const [read, setRead] = useState<number>();
  if (shown && found.isSuccess && read !== shown.opening) setRead(shown.opening);
  if (!shown) return null;
  const common = { open: opened !== null, overview, onClose };
  if (shown.value.kind === "new")
    return <VisitDialog key={shown.opening} {...common} visit={undefined} />;
  if (!found.data) {
    // the read fails right after a delete too, and the window that showed the visit leaves by itself
    const lost = found.isError && read !== shown.opening && opened !== null;
    return lost ? (
      <LoadFailure error={found.error} back="/m/sport/gym" onRetry={() => void found.refetch()} />
    ) : null;
  }
  return <VisitDialog key={shown.opening} {...common} visit={found.data.visit} />;
}
