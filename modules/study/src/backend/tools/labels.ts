import type { ToolLabel } from "@mosaic/sdk";

const label = (ru: string, en: string): ToolLabel => ({ ru, en });

export const LABELS = {
  overview: label("Смотрю задания по учёбе", "Look at the study tasks"),
  subjects: label("Смотрю предметы", "Look at the subjects"),
  subject: label("Открываю предмет", "Open a subject"),
  addHomework: label("Новое задание", "New homework"),
  updateHomework: label("Изменить задание", "Change homework"),
  completeHomework: label("Отметить задание", "Tick homework"),
  removeHomework: label("Удалить задание", "Delete homework"),
  addLabs: label("Новые лабораторные", "New labs"),
  setLab: label("Изменить лабораторную", "Change a lab"),
  removeLab: label("Удалить лабораторную", "Delete a lab"),
  saveSubject: label("Записать предмет", "Save a subject"),
  mergeSubjects: label("Объединить предметы", "Merge subjects"),
  removeSubject: label("Удалить предмет", "Delete a subject"),
  addLessons: label("Добавить пары", "Add lessons"),
  removeLesson: label("Убрать пару", "Remove a lesson"),
  setCalendar: label("Выбрать календарь пар", "Choose the calendar of lessons"),
  removeSource: label("Убрать пары пакета", "Remove the lessons of a package"),
  attach: label("Прикрепить файлы", "Attach files"),
  detach: label("Открепить файл", "Detach a file"),
  sendToTasks: label("Добавить в задачи", "Put into tasks"),
  note: label("Заметка по учёбе", "A study note"),
};
