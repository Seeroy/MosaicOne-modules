import { defineView, type OwnerContext, type UiNode, type ViewDefinition } from "@mosaic/sdk";
import type { z } from "zod";

export type Row = readonly [label: string, value: string | undefined];

interface Card {
  title: string;
  sub?: string | undefined;
  rows: readonly Row[];
}

const nodeOf = ({ title, sub, rows }: Card): UiNode => ({
  type: "card",
  title,
  ...(sub && { sub }),
  children: [
    {
      type: "kv",
      items: rows.flatMap(([label, value]) => (value ? [{ label, value }] : [])),
    },
  ],
});

export function card<Schema extends z.ZodType>(
  id: string,
  title: { ru: string; en: string },
  params: Schema,
  describe: (payload: z.output<Schema>, ctx: OwnerContext) => Promise<Card>,
): ViewDefinition {
  return defineView<Schema, Card>({
    id,
    title,
    params,
    load: async ({ params: payload, ctx }) => describe(payload, ctx),
    render: nodeOf,
  });
}
