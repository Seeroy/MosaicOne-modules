import type { LimitView } from "../../shared/contract.ts";
import type { LimitFields } from "../../shared/input.ts";

/** a limit as the route takes it, without what the screen counted */
export const limitBody = ({
  categoryId,
  period,
  minutes,
  channel,
  enabled,
}: LimitView | LimitFields): LimitFields => ({ categoryId, period, minutes, channel, enabled });
