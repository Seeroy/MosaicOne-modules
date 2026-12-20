import { type AutomationDefinition, defineAutomation } from "@mosaic/sdk";
import { syncNotices } from "./actions/notices.ts";
import type { Services } from "../services.ts";

/** places reminders that could not be placed at the write, and speaks up when nobody can keep them */
export const membershipWatch = (services: Services): AutomationDefinition =>
  defineAutomation({
    key: "memberships",
    title: {
      ru: "Следить за окончанием абонемента и остатком посещений",
      en: "Watch the end of the membership and the visits left",
    },
    trigger: { cron: "30 9 * * *", timeZone: "user" },
    run: ({ ctx }) => syncNotices(services, ctx),
  });
