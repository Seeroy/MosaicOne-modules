import type { CounterProvider } from "@mosaic/sdk";
import { debtsOf, dueDateOf, idOf } from "../domain/board.ts";
import { mirroredIds } from "./actions/mirror.ts";
import { loadBoard } from "./load-board.ts";
import type { Services } from "./services.ts";

/** the debts, beside the module in the menu; no language is asked, the number needs none */
export function studyCounter(services: Services): CounterProvider {
  return async ({ userId, timeZone }) => {
    const board = await loadBoard(services, { userId, timeZone, locale: "ru" });
    // a dated debt shown in tasks is counted there already
    const mirrored = await mirroredIds(services, userId);
    return debtsOf(board).filter((task) => dueDateOf(task) === null || !mirrored.has(idOf(task)))
      .length;
  };
}
