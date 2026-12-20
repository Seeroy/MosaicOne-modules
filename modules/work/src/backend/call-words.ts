import type { ToolLabel } from "@mosaic/sdk";

export const LABELS = {
  status: { ru: "Рабочее время сейчас", en: "Working time now" },
  entries: { ru: "Записи о работе", en: "Work entries" },
  report: { ru: "Отчёт о работе", en: "Work report" },
  start: { ru: "Таймер работы", en: "Work timer" },
  stop: { ru: "Остановка таймера", en: "Timer stop" },
  add: { ru: "Запись о работе", en: "Work entry" },
  update: { ru: "Изменение записи о работе", en: "Work entry change" },
  remove: { ru: "Удаление записи о работе", en: "Work entry deletion" },
  countFocus: { ru: "Фокус в рабочее время", en: "Focus as work" },
  project: { ru: "Изменение проекта", en: "Project change" },
} as const satisfies Record<string, ToolLabel>;
