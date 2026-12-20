import { defineBackend } from "@mosaic/sdk";
import { workBrief } from "./brief.ts";
import { workLayer } from "./calendar-layer.ts";
import { createAnnounce } from "./changes.ts";
import { workCommands } from "./commands.ts";
import { workExport } from "./data-export.ts";
import { createEntriesStore } from "./entries-store.ts";
import { entryTools } from "./entry-tools.ts";
import { FOCUS_COMPLETED, focusOffer } from "./focus-offer.ts";
import { forgottenTimer } from "./forgotten.ts";
import { linkableWork } from "./linkable.ts";
import { createMemory } from "./memory.ts";
import { createProjectChanges } from "./project-changes.ts";
import { createProjectsStore } from "./projects-store.ts";
import { createRecords } from "./records.ts";
import { reportTools } from "./report-tools.ts";
import { workRoutes } from "./routes.ts";
import { createSummary } from "./summary.ts";
import { timerTools } from "./timer-tools.ts";
import { createTimer } from "./timer.ts";
import { workViews } from "./views.ts";
import type { WorkDb } from "./work-db.ts";

export default defineBackend({
  activate(ctx) {
    const db = ctx.db<WorkDb>();
    const entries = createEntriesStore(db);
    const projects = createProjectsStore(db);
    const memory = createMemory(ctx);
    const announce = createAnnounce(ctx, memory);
    const writes = { entries, projects, memory, announce };
    const summary = createSummary(ctx, entries);

    ctx.tools.register([
      ...timerTools(createTimer(writes), summary, projects),
      ...entryTools(createRecords(writes), summary),
      ...reportTools(summary, createProjectChanges(projects, memory, announce)),
    ]);
    ctx.views.register(workViews(summary));
    for (const command of workCommands(summary)) ctx.commands.register(command);
    ctx.calendar.registerLayer(workLayer(entries));
    ctx.brief.register(workBrief(summary));
    ctx.automations.register(forgottenTimer(ctx, entries));
    ctx.events.on(FOCUS_COMPLETED, focusOffer(ctx, entries, memory));
    ctx.export.register(workExport(entries));
    for (const kind of linkableWork(entries, projects)) ctx.links.register(kind);
    ctx.http.routes(workRoutes({ summary, entries, projects }));
  },
});
