import type { ToolLabel } from "@mosaic/sdk";

const label = (ru: string, en: string): ToolLabel => ({ ru, en });

export const LABELS = {
  overview: label("Смотрю финансы", "Look at the finances"),
  operations: label("Ищу операции", "Look for operations"),
  accounts: label("Смотрю счета", "Look at the accounts"),
  categories: label("Смотрю категории", "Look at the categories"),
  expense: label("Записать расход", "Record an expense"),
  income: label("Записать доход", "Record income"),
  transfer: label("Записать перевод", "Record a transfer"),
  change: label("Изменить операцию", "Change an operation"),
  remove: label("Удалить операцию", "Delete an operation"),
  receipt: label("Предложить расход по чеку", "Offer an expense of a receipt"),
  saveAccount: label("Сохранить счёт", "Save an account"),
  removeAccount: label("Удалить счёт", "Delete an account"),
  saveCategory: label("Сохранить категорию", "Save a category"),
  removeCategory: label("Удалить категорию", "Delete a category"),
  saveRule: label("Сохранить правило", "Save a rule"),
  removeRule: label("Удалить правило", "Delete a rule"),
  saveBudget: label("Задать бюджет", "Set a budget"),
  removeBudget: label("Убрать бюджет", "Remove a budget"),
  applyImport: label("Добавить операции из выписки", "Add the operations of a statement"),
  revertImport: label("Отменить импорт выписки", "Revert a statement import"),
};
