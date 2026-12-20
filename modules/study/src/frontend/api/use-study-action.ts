import { type ActionOutcome, useAction, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { useQueryClient } from "@tanstack/react-query";

/** A button of the screen: the tool runs under the write policy, then everything is read again */
export function useStudyAction() {
  const { run, busy } = useAction();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  const ask = async (tool: string, input: Record<string, unknown>): Promise<ActionOutcome> => {
    const outcome = await run({ tool, input });
    await client.invalidateQueries({ queryKey: key() });
    return outcome;
  };
  const act = async (tool: string, input: Record<string, unknown>): Promise<boolean> =>
    (await ask(tool, input)).status === "done";
  return { act, ask, busy };
}
