import type { ScreenProps } from "@mosaic/sdk/frontend";
import { SubjectGrid } from "./SubjectGrid.tsx";
import { SubjectPage } from "./SubjectPage.tsx";

/** `/m/study/subjects` lists the subjects, `/m/study/subjects/<id>` is one of them */
export function SubjectsScreen({ params }: Partial<ScreenProps>) {
  const id = params?.["id"];
  return id === undefined ? <SubjectGrid /> : <SubjectPage key={id} id={id} />;
}
