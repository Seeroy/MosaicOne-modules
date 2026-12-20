// the pieces the report is made of, in the plain objects pdfmake reads

export type Block = Record<string, unknown>;

const INK = "#1f1d19";
const MUTED = "#77736a";
const LINE = "#d9d5ca";
export const ACCENT = "#9a5800";

export const STYLES = {
  defaultStyle: { fontSize: 9.5, color: INK, lineHeight: 1.25 },
  styles: {
    title: { fontSize: 22, bold: true },
    sub: { fontSize: 10, color: MUTED },
    section: { fontSize: 13, bold: true, color: ACCENT, margin: [0, 18, 0, 8] },
    head: { bold: true, fontSize: 8.5, color: MUTED },
    note: { fontSize: 8.5, color: MUTED },
  },
};

export const section = (text: string): Block => ({ text, style: "section" });

export const note = (text: string): Block => ({ text, style: "note", margin: [0, 4, 0, 0] });

const RULES = {
  hLineWidth: (index: number) => (index === 0 ? 0 : 0.5),
  vLineWidth: () => 0,
  hLineColor: () => LINE,
  paddingLeft: (index: number) => (index === 0 ? 0 : 6),
  paddingTop: () => 4,
  paddingBottom: () => 4,
};

export interface Column {
  title: string;
  width: number | "*" | "auto";
  right?: boolean;
}

/** a table whose heading repeats on every page */
export function table(columns: readonly Column[], rows: readonly (readonly string[])[]): Block {
  const cell = (text: string, index: number) => ({
    text,
    alignment: columns[index]?.right ? "right" : "left",
  });
  return {
    layout: RULES,
    table: {
      headerRows: 1,
      widths: columns.map((column) => column.width),
      body: [
        columns.map((column, index) => ({ ...cell(column.title, index), style: "head" })),
        ...rows.map((row) => row.map(cell)),
      ],
    },
  };
}

/** label and value pairs in two columns; pairs without a value are left out */
export function facts(pairs: readonly (readonly [string, string | null | undefined])[]): Block {
  const known = pairs.flatMap(([label, value]) => (value ? [[label, value] as const] : []));
  const half = Math.ceil(known.length / 2);
  const list = (part: typeof known) => ({
    layout: RULES,
    table: {
      widths: ["auto", "*"],
      body:
        part.length > 0
          ? part.map(([label, value]) => [
              { text: label, color: MUTED },
              { text: value, alignment: "right" },
            ])
          : [["", ""]],
    },
  });
  return { columns: [list(known.slice(0, half)), list(known.slice(half))], columnGap: 24 };
}

const BAR_WIDTH = 150;

/** a bar as long as the value is against the largest of its table */
export const bar = (share: number): Block => ({
  canvas: [
    {
      type: "rect",
      x: 0,
      y: 3,
      w: Math.max(1, Math.round(BAR_WIDTH * share)),
      h: 6,
      r: 2,
      color: ACCENT,
    },
  ],
});

export function bars(rows: ReadonlyArray<{ label: string; value: string; share: number }>): Block {
  return {
    layout: RULES,
    table: {
      widths: [110, BAR_WIDTH + 10, "*"],
      body: rows.map((row) => [row.label, bar(row.share), { text: row.value, alignment: "right" }]),
    },
  };
}
