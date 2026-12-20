import { callLine, defineTool, type ToolDefinition, type ToolRunContext } from "@mosaic/sdk";
import { z } from "zod";
import { Id } from "../../../shared/input.ts";
import { FreezeInput, MembershipInput, UnfreezeInput } from "../../../shared/gym/input.ts";
import { freeze, type Frozen, undoFreeze, unfreeze } from "../actions/freezes.ts";
import { mustHeld } from "../actions/held.ts";
import { removeMembership, saveMembership, undoSave } from "../actions/memberships.ts";
import { membershipLine } from "../present.ts";
import type { Services } from "../../services.ts";
import { gymWordsOf } from "../words.ts";
import { LABELS } from "../../tools/labels.ts";
import { FrozenSnapshot, SavedSnapshot } from "./snapshots.ts";
import { undoable } from "./undoable.ts";

export function membershipTools(services: Services): ToolDefinition[] {
  const answer = async ({ id }: { id: string }, ctx: ToolRunContext) =>
    membershipLine(await mustHeld(services, ctx, id), ctx.locale);

  const clubOf = async (ctx: ToolRunContext, id: string | undefined): Promise<string | undefined> =>
    id ? (await mustHeld(services, ctx, id)).membership.club : undefined;

  const frozen = <Input>(
    name: string,
    run: (input: Input, ctx: ToolRunContext) => Promise<Frozen>,
  ) =>
    undoable(services, name, FrozenSnapshot, {
      run,
      back: (done, ctx) => undoFreeze(services, ctx, done),
      answer,
    });

  const save = defineTool({
    name: "sport.save_membership",
    label: LABELS.saveMembership,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.saveMembership, ctx.locale, input.club ?? (await clubOf(ctx, input.id))),
    description:
      "Write down or change a membership: the club, a number of visits or unlimited, the first and last day; `куплен абонемент на 12 занятий до 1 марта`. For a change pass id, only the fields given change. A pass already in use takes usedBefore. Can be undone",
    kind: "write",
    reversible: true,
    input: MembershipInput,
    ...undoable(services, "save_membership", SavedSnapshot, {
      run: (input: z.output<typeof MembershipInput>, ctx) => saveMembership(services, ctx, input),
      back: (done, ctx) => undoSave(services, ctx, done),
      answer,
    }),
  });

  const stop = defineTool({
    name: "sport.freeze_membership",
    label: LABELS.freeze,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.freeze, ctx.locale, await clubOf(ctx, input.id)),
    description:
      "Freeze a membership: frozen days are added to its end and visits are not charged during them. Without until it lasts until sport.unfreeze_membership. Can be undone",
    kind: "write",
    reversible: true,
    input: FreezeInput,
    ...frozen<z.output<typeof FreezeInput>>("freeze", (input, ctx) => freeze(services, ctx, input)),
  });

  const resume = defineTool({
    name: "sport.unfreeze_membership",
    label: LABELS.unfreeze,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.unfreeze, ctx.locale, await clubOf(ctx, input.id)),
    description:
      "End the freeze of a membership from today, or drop one that has not begun. Can be undone",
    kind: "write",
    reversible: true,
    input: UnfreezeInput,
    ...frozen<z.output<typeof UnfreezeInput>>("unfreeze", (input, ctx) =>
      unfreeze(services, ctx, input),
    ),
  });

  const remove = defineTool({
    name: "sport.remove_membership",
    label: LABELS.removeMembership,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.removeMembership, ctx.locale, await clubOf(ctx, input.id)),
    description:
      "Delete a membership written by mistake. Its visits stay in the history. An ended membership needs no deleting",
    kind: "destructive",
    input: z.object({ id: Id }),
    preview: async ({ input, ctx }) => {
      const { membership, state } = await mustHeld(services, ctx, input.id);
      const visits = state.used - membership.usedBefore;
      return {
        kind: "summary",
        text: gymWordsOf(ctx.locale).removeMembership(membership.club, visits),
      };
    },
    run: async ({ input, ctx }) => ({
      removed: await removeMembership(services, ctx, input.id),
    }),
  });

  return [save, stop, resume, remove];
}
