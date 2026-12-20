import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import type { PolicyView } from "../../shared/insurance-contract.ts";
import { dayText } from "../common/format.ts";
import { PolicyBody } from "./PolicyBody.tsx";

/** policies that are over or wait for their turn */
export function PastPolicies({
  car,
  policies,
  drivers,
  currency,
}: {
  car: string;
  policies: readonly PolicyView[];
  drivers: readonly string[];
  currency: string;
}) {
  const t = useT();
  const locale = useLocale();
  if (policies.length === 0) return null;
  return (
    <div className="flex flex-col gap-2 lg:col-span-2">
      {policies.map((policy) => (
        <Disclosure
          key={policy.id}
          title={`${t(`policyKinds.${policy.kind}`)}, ${dayText(policy.startsOn, locale)} - ${dayText(policy.endsOn, locale)}`}
        >
          <div className="flex flex-col gap-3">
            <PolicyBody car={car} policy={policy} drivers={drivers} currency={currency} />
          </div>
        </Disclosure>
      ))}
    </div>
  );
}
