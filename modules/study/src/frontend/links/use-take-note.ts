import { useNavigate } from "@mosaic/sdk/frontend";
import { NoteTakenSchema } from "../../shared/contract.ts";
import { useStudyAction } from "../api/use-study-action.ts";

/** opens the note of a lab, a homework or a class, written empty the first time */
export function useTakeNote() {
  const navigate = useNavigate();
  const { ask, busy } = useStudyAction();
  const take = async (id: string, date?: string): Promise<void> => {
    const outcome = await ask("study.note", { id, ...(date !== undefined && { date }) });
    if (outcome.status !== "done") return;
    const taken = NoteTakenSchema.safeParse(outcome.result);
    if (taken.success && taken.data.path) navigate(taken.data.path);
  };
  return { take, busy };
}
