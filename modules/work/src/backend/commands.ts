import type { CommandDefinition } from "@mosaic/sdk";
import { formatDuration } from "../duration.ts";
import { ProjectName } from "./schemas.ts";
import { timerLine, weekLine } from "./status-lines.ts";
import type { Summary } from "./summary.ts";
import { words } from "./words.ts";

/** The bot commands `/work_start`, `/work_stop` and `/work_today` */
export function workCommands(summary: Summary): CommandDefinition[] {
  return [
    {
      name: "start",
      description: {
        ru: "Начать работу: /work_start [проект]",
        en: "Start work: /work_start [project]",
      },
      run: async ({ args }) => {
        const project = ProjectName.safeParse(args);
        return { tool: "work.start", input: project.success ? { project: project.data } : {} };
      },
    },
    {
      name: "stop",
      description: { ru: "Закончить работу", en: "Stop work" },
      run: async () => ({ tool: "work.stop", input: {} }),
    },
    {
      name: "today",
      description: { ru: "Сколько отработано сегодня", en: "Worked today" },
      run: async ({ ctx }) => {
        const current = await summary.current(ctx);
        const lines = [
          words(ctx.locale).today(formatDuration(current.todayMinutes, ctx.locale)),
          weekLine(current, ctx.locale),
          ...timerLine(current, ctx.locale, ctx.timeZone),
        ];
        return { reply: lines.join("\n") };
      },
    },
  ];
}
