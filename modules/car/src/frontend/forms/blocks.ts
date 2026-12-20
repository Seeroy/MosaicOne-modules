import type { FieldSpec } from "./specs.ts";

export type Block =
  | { kind: "choice"; spec: FieldSpec }
  | { kind: "card"; key: string; rows: FieldSpec[][] };

/** the fields as they stand on a form: cards of rows, and rows of chips between them */
export function blocksOf(specs: readonly FieldSpec[]): Block[] {
  const blocks: Block[] = [];
  let card: FieldSpec[][] | null = null;
  let joins = false;
  for (const spec of specs) {
    if (spec.kind === "select") {
      blocks.push({ kind: "choice", spec });
      card = null;
      joins = false;
      continue;
    }
    if (card === null || spec.apart) {
      card = [];
      blocks.push({ kind: "card", key: spec.name, rows: card });
      joins = false;
    }
    const row: FieldSpec[] | undefined = joins ? card.at(-1) : undefined;
    if (row) row.push(spec);
    else card.push([spec]);
    joins = !row && spec.pair === true;
  }
  return blocks;
}
