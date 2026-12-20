import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { ApplyImportInput, Id } from "../../shared/input.ts";
import { changed } from "../actions/changed.ts";
import { applyImport, dropImport, mustImport, planImport } from "../actions/import.ts";
import { summaryText } from "../preview.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { ImportSnapshot } from "./snapshots.ts";
import { undoable } from "./undoable.ts";

const RevertInput = z.object({ importId: Id });

export function importTools(services: Services): ToolDefinition[] {
  const apply = defineTool({
    name: "finance.apply_import",
    label: LABELS.applyImport,
    summary: async ({ input, ctx }) => {
      const { many } = await planImport(services, ctx, input);
      return callLine(LABELS.applyImport, ctx.locale, wordsOf(ctx.locale).imported(many.length));
    },
    description:
      "Used by the import screen after the owner has looked through the preview of a statement. A file cannot be sent in a chat: point the owner to the screen /m/finance/operations",
    kind: "write",
    reversible: true,
    input: ApplyImportInput,
    ...undoable(services, "apply_import", ImportSnapshot, {
      run: async (input: z.output<typeof ApplyImportInput>, ctx) => {
        const done = await applyImport(services, ctx, input);
        await changed(services, ctx, done.importId);
        return done;
      },
      back: async ({ importId }, ctx) => {
        await dropImport(services, ctx.userId, importId, "preview");
        await changed(services, ctx, importId);
      },
      answer: async (done) => done,
    }),
  });

  const textOf = async (importId: string, userId: string, locale: string): Promise<string> => {
    const kept = await mustImport(services, userId, importId, "applied");
    return `${kept.fileName}. ${wordsOf(locale).imported(kept.added)}`;
  };

  const revert = defineTool({
    name: "finance.revert_import",
    label: LABELS.revertImport,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.revertImport,
        ctx.locale,
        await textOf(input.importId, ctx.userId, ctx.locale),
      ),
    description: "Take out every operation a statement import added, by importId",
    kind: "destructive",
    input: RevertInput,
    preview: async ({ input, ctx }) =>
      summaryText(await textOf(input.importId, ctx.userId, ctx.locale)),
    run: async ({ input, ctx }) => {
      await mustImport(services, ctx.userId, input.importId, "applied");
      const removed = await dropImport(services, ctx.userId, input.importId, "reverted");
      await changed(services, ctx, input.importId);
      return { removed };
    },
  });

  return [apply, revert];
}
