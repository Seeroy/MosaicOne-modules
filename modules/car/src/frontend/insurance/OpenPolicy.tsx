import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page } from "@mosaic/ui/components/page";
import { useEffect } from "react";
import { InsuranceData } from "../../shared/insurance-contract.ts";
import { useRead } from "../api/use-read.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { chooseCar } from "../common/use-chosen-car.ts";

/** finds whose the policy is, chooses that car and shows its insurance */
export function OpenPolicy({ id }: { id: string }) {
  const t = useT();
  const navigate = useNavigate();
  const found = useRead("/policy", InsuranceData, { id }, { keep: false });
  const car = found.data?.car?.id;
  useEffect(() => {
    if (!car) return;
    chooseCar(car);
    navigate("/m/car/insurance", { replace: true });
  }, [car, navigate]);
  return (
    <Page>
      {found.isError ? (
        <LoadFailure error={found.error} onRetry={() => void found.refetch()} />
      ) : (
        <Skeleton label={t("loading")} />
      )}
    </Page>
  );
}
