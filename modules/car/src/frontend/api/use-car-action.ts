import { type ActionOutcome, useAction, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { useQueryClient } from "@tanstack/react-query";

/** A button of a screen: the tool runs under the write policy, which answers with its own toast */
export function useCarAction() {
  const { run, busy } = useAction();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  const attempt = async (tool: string, input: object): Promise<ActionOutcome> => {
    const outcome = await run({ tool, input });
    await client.invalidateQueries({ queryKey: key() });
    return outcome;
  };
  const act = async (tool: string, input: object): Promise<boolean> =>
    (await attempt(tool, input)).status === "done";
  return { act, busy };
}
