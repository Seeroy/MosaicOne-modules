import { useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { PolicyView } from "../../shared/insurance-contract.ts";
import type { PolicyKind } from "../../shared/kinds.ts";
import { Section } from "../common/Section.tsx";
import { SectionLink } from "../common/SectionLink.tsx";
import { NoPolicy } from "./NoPolicy.tsx";
import { PolicyBody } from "./PolicyBody.tsx";
import { PolicyDialog } from "./PolicyDialog.tsx";

export function PolicySection({
  car,
  name,
  kind,
  policy,
  drivers,
  currency,
  archived,
}: {
  car: string;
  /** the name of the car, for the words sent to the assistant */
  name: string;
  kind: PolicyKind;
  policy: PolicyView | null;
  drivers: readonly string[];
  currency: string;
  archived: boolean;
}) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  return (
    <Section
      bare
      title={t(`policyKinds.${kind}`)}
      action={
        policy &&
        !archived && <SectionLink label={t("insurance.renew")} onClick={() => setAdding(true)} />
      }
    >
      {policy && <PolicyBody car={car} policy={policy} drivers={drivers} currency={currency} />}
      {!policy && !archived && <NoPolicy kind={kind} car={name} onAdd={() => setAdding(true)} />}
      {adding && (
        <PolicyDialog car={car} kind={kind} drivers={drivers} onClose={() => setAdding(false)} />
      )}
    </Section>
  );
}
