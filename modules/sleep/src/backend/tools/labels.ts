import type { ToolLabel } from "@mosaic/sdk";

export const LABELS = {
  summary: { ru: "Сон за период", en: "Sleep over a period" },
  night: { ru: "Одна ночь", en: "One night" },
  tonight: { ru: "Когда лечь сегодня", en: "When to go to bed tonight" },
  patterns: { ru: "Закономерности сна", en: "Sleep patterns" },
  log: { ru: "Записать сон", en: "Log a night" },
  propose: { ru: "Черновик ночи", en: "Draft a night" },
  remove: { ru: "Удалить ночь", en: "Remove a night" },
} as const satisfies Record<string, ToolLabel>;
