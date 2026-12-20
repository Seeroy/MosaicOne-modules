import type { ToolDefinition } from "@mosaic/sdk";
import type { Services } from "../services.ts";
import { bookTools } from "./book-tools.ts";
import { mealTools } from "./meal-tools.ts";
import { readTools } from "./read-tools.ts";

export const foodTools = (services: Services): ToolDefinition[] => [
  ...readTools(services),
  ...mealTools(services),
  ...bookTools(services),
];
