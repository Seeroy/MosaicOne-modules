import type { ToolLabel } from "@mosaic/sdk";

export const LABELS = {
  day: { ru: "Питание за день", en: "Food of a day" },
  summary: { ru: "Питание за период", en: "Food over a period" },
  products: { ru: "Свои продукты", en: "Own products" },
  search: { ru: "Поиск продукта", en: "Search a product" },
  barcode: { ru: "Продукт по штрихкоду", en: "Product by barcode" },
  propose: { ru: "Черновик приёма пищи", en: "Draft a meal" },
  log: { ru: "Записать еду", en: "Log food" },
  repeat: { ru: "Повторить приём пищи", en: "Repeat a meal" },
  editItem: { ru: "Исправить порцию", en: "Correct a portion" },
  water: { ru: "Записать воду", en: "Log water" },
  goals: { ru: "Цели питания", en: "Food goals" },
  saveProduct: { ru: "Сохранить продукт", en: "Save a product" },
  removeMeal: { ru: "Удалить приём пищи", en: "Remove a meal" },
  removeProduct: { ru: "Удалить продукт", en: "Remove a product" },
} as const satisfies Record<string, ToolLabel>;
