import { CHANGED } from "../module.ts";
import type { Services } from "../services.ts";

/** open screens and widgets read again; a write that went through must not fail over this */
export async function changed(services: Services, userId: string, id: string): Promise<void> {
  try {
    await services.ctx.events.emit(CHANGED, { id }, { userId });
  } catch (error: unknown) {
    services.ctx.logger.warn("the change was not announced", { error: String(error) });
  }
}
