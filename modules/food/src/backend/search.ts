import { refType, type SearchHit, type SearchProvider } from "@mosaic/sdk";
import { MODULE_ID } from "./module.ts";
import type { Services } from "./services.ts";

export function foodSearch(services: Services): SearchProvider[] {
  return [
    {
      id: "products",
      title: "Продукты",
      search: async ({ userId, query, limit }): Promise<SearchHit[]> => {
        if (query.trim() === "") return [];
        return (await services.products.list(userId, { words: query, limit })).map((product) => ({
          id: product.id,
          title: product.name,
          ...(product.brand && { snippet: product.brand }),
          path: `/m/food/products/${product.id}`,
          ref: { type: refType(MODULE_ID, "product"), id: product.id },
        }));
      },
    },
    {
      id: "meals",
      title: "Дневник питания",
      search: async ({ userId, query, limit }): Promise<SearchHit[]> => {
        if (query.trim() === "") return [];
        return (await services.meals.find(userId, query, limit)).map((meal) => ({
          id: meal.id,
          // the search tells no language, so the day is written as it is kept
          title: `Еда ${meal.date}`,
          snippet: meal.items
            .map((item) => item.name)
            .join(", ")
            .slice(0, 160),
          path: `/m/food/${meal.id}`,
          ref: { type: refType(MODULE_ID, "meal"), id: meal.id },
        }));
      },
    },
  ];
}
