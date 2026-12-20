import { z } from "zod";
import type { NoticeRules } from "../../domain/gym/notices.ts";
import type { Hub } from "../hub.ts";

const Settings = z.object({
  noticeDays: z.coerce.number().int().min(1).max(60).catch(7),
  lowVisits: z.coerce.number().int().min(0).max(50).catch(2),
});

/** when to remind about a membership; nonsense falls back to the usual */
export async function readRules(hub: Hub): Promise<NoticeRules> {
  const [noticeDays, lowVisits] = await Promise.all(
    Settings.keyof().options.map((key) => hub.config.get(key)),
  );
  return Settings.parse({ noticeDays: noticeDays ?? undefined, lowVisits: lowVisits ?? undefined });
}
