import { type ScreenProps, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { useOverview } from "../api/use-screens.ts";
import { Loaded } from "../common/Loaded.tsx";
import { CarProfile } from "./CarProfile.tsx";

/** The screen at `/m/car/cars/:id` */
export function CarScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const overview = useOverview(params?.["id"] ?? "");
  return (
    <Page>
      <PageHeader title={overview.data?.car.name ?? t("car.one")} />
      <Loaded query={overview}>{(data) => <CarProfile key={data.car.id} data={data} />}</Loaded>
    </Page>
  );
}
