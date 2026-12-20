import { type ScreenProps, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { useReminder } from "../api/use-screens.ts";
import { Loaded } from "../common/Loaded.tsx";
import { ReminderBoard } from "./ReminderBoard.tsx";

/** The screen at `/m/car/service/:id` */
export function ReminderScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const detail = useReminder(params?.["id"] ?? "");
  return (
    <Page>
      <PageHeader
        title={detail.data?.reminder.title ?? t("service.one")}
        subtitle={detail.data?.car.name}
      />
      <Loaded query={detail}>{(data) => <ReminderBoard detail={data} />}</Loaded>
    </Page>
  );
}
