import { useLastOpened } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { MembershipView } from "../../../shared/gym/contract.ts";
import { MissingNotice } from "../../common/MissingNotice.tsx";
import { MembershipDialog } from "./MembershipDialog.tsx";

export type OpenedMembership = { kind: "new" } | { kind: "saved"; id: string };

/** The window over a membership of an address, or over a new one */
export function MembershipWindow({
  opened,
  memberships,
  today,
  onClose,
}: {
  opened: OpenedMembership | null;
  memberships: readonly MembershipView[];
  today: string;
  onClose: () => void;
}) {
  const shown = useLastOpened(opened);
  const [found, setFound] = useState<number>();
  if (!shown) return null;
  const { value, opening } = shown;
  const membership =
    value.kind === "saved" ? memberships.find((item) => item.id === value.id) : undefined;
  if (membership && found !== opening) setFound(opening);
  if (value.kind === "saved" && !membership) {
    // the one just deleted is gone too, and the window that showed it leaves by itself
    return found !== opening && opened !== null ? <MissingNotice onBack={onClose} /> : null;
  }
  return (
    <MembershipDialog
      key={opening}
      open={opened !== null}
      membership={membership}
      today={today}
      onClose={onClose}
    />
  );
}
