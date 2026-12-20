import { useAction, useModuleQueryKey } from "@mosaic/sdk/frontend";
import { useQueryClient } from "@tanstack/react-query";

/** A button of the screen: the tool runs under the write policy, then everything is read again */
export function useWorkAction() {
  const { run, busy } = useAction();
  const key = useModuleQueryKey();
  const client = useQueryClient();
  const act = async (tool: string, input: Record<string, unknown> = {}): Promise<boolean> => {
    const outcome = await run({ tool, input });
    await client.invalidateQueries({ queryKey: key() });
    return outcome.status === "done";
  };
  return { act, busy };
}
