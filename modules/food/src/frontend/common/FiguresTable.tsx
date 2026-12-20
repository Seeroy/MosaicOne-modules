import { useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";

/** The figures of a chart as a table, for reading them without colour or pointer */
export function FiguresTable({
  head,
  rows,
}: {
  head: readonly string[];
  /** the first cell of a row names it and is its key */
  rows: ReadonlyArray<readonly string[]>;
}) {
  const t = useT();
  return (
    <Disclosure title={t("chart.table")} titleClassName="text-muted-foreground text-xs">
      <div className="max-h-72 overflow-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-muted-foreground text-left">
              {head.map((name, index) => (
                <th
                  key={name}
                  scope="col"
                  className={`py-1 pr-3 font-medium whitespace-nowrap ${index > 0 ? "text-right" : ""}`}
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {rows.map(([name, ...cells]) => (
              <tr key={name} className="border-border border-t">
                <th scope="row" className="py-1.5 pr-3 text-left font-normal whitespace-nowrap">
                  {name}
                </th>
                {cells.map((cell, index) => (
                  <td
                    // the cells of a row keep their places
                    key={index}
                    className="py-1.5 pr-3 text-right whitespace-nowrap"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Disclosure>
  );
}
