import { POLICY_KINDS } from "../../shared/kinds.ts";
import { useInsurance } from "../api/use-screens.ts";
import { Loaded } from "../common/Loaded.tsx";
import { DriversCard } from "./DriversCard.tsx";
import { EstimateCard } from "./EstimateCard.tsx";
import { PastPolicies } from "./PastPolicies.tsx";
import { PolicySection } from "./PolicySection.tsx";

export function InsuranceBoard({ car, archived }: { car: string; archived: boolean }) {
  const insurance = useInsurance(car);
  return (
    <Loaded query={insurance}>
      {(data) => {
        const currency = data.car?.currency ?? "RUB";
        return (
          <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
            {POLICY_KINDS.map((kind) => (
              <PolicySection
                key={kind}
                car={car}
                name={data.car?.name ?? ""}
                kind={kind}
                policy={data[kind]}
                drivers={data.drivers.map((driver) => driver.name)}
                currency={currency}
                archived={archived}
              />
            ))}
            <DriversCard car={car} data={data} currency={currency} />
            {data.estimate && <EstimateCard estimate={data.estimate} currency={currency} />}
            <PastPolicies
              car={car}
              policies={data.other}
              drivers={data.drivers.map((driver) => driver.name)}
              currency={currency}
            />
          </div>
        );
      }}
    </Loaded>
  );
}
