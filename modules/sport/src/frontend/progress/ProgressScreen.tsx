import type { ScreenProps } from "@mosaic/sdk/frontend";
import { ExercisePage } from "./ExercisePage.tsx";
import { ProgressOverview } from "./ProgressOverview.tsx";

/** `/m/sport/progress` is the weeks and the exercises, `/m/sport/progress/<id>` is one of them */
export function ProgressScreen({ params }: Partial<ScreenProps>) {
  const id = params?.["id"];
  return id === undefined ? <ProgressOverview /> : <ExercisePage key={id} id={id} />;
}
