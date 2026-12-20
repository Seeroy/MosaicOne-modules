import type { ToolLabel } from "@mosaic/sdk";

const label = (ru: string, en: string): ToolLabel => ({ ru, en });

export const LABELS = {
  journal: label("Смотрю журнал тренировок", "Look at the workout journal"),
  workout: label("Открываю тренировку", "Open a workout"),
  records: label("Смотрю рекорды", "Look at the records"),
  progress: label("Смотрю прогресс", "Look at the progress"),
  summary: label("Считаю неделю тренировок", "Count the training week"),
  programs: label("Смотрю программы", "Look at the programmes"),
  propose: label("Планирую неделю", "Plan the week"),
  log: label("Записать тренировку", "Log a workout"),
  save: label("Изменить тренировку", "Change a workout"),
  complete: label("Отметить тренировку сделанной", "Mark a workout done"),
  remove: label("Удалить тренировку", "Delete a workout"),
  acceptWeek: label("Поставить план недели", "Put the week plan"),
  saveProgram: label("Записать программу", "Save a programme"),
  removeProgram: label("Удалить программу", "Delete a programme"),
  saveExercise: label("Изменить упражнение", "Change an exercise"),
  mergeExercises: label("Объединить упражнения", "Merge exercises"),
  gymStatus: label("Смотрю абонемент", "Look at the membership"),
  visits: label("Смотрю посещения зала", "Look at the gym visits"),
  checkIn: label("Отметить посещение зала", "Mark a gym visit"),
  logVisit: label("Записать посещение и тренировку", "Log a visit and its workout"),
  saveVisit: label("Изменить посещение", "Change a visit"),
  removeVisit: label("Удалить посещение", "Delete a visit"),
  saveMembership: label("Записать абонемент", "Save a membership"),
  freeze: label("Заморозить абонемент", "Freeze the membership"),
  unfreeze: label("Разморозить абонемент", "Unfreeze the membership"),
  removeMembership: label("Удалить абонемент", "Delete a membership"),
};
