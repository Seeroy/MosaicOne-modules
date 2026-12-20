import { useT } from "@mosaic/sdk/frontend";

export function SampleTable({ sample }: { sample: string[][] }) {
  const t = useT();
  return (
    <div className="border-border rounded-control overflow-x-auto border">
      <table className="w-full font-mono text-xs">
        <caption className="sr-only">{t("import.sample")}</caption>
        <tbody>
          {sample.map((row, y) => (
            // the lines of a file have no id and never move
            <tr key={y} className="border-border border-b last:border-0 first:font-bold">
              {row.map((cell, x) => (
                <td key={x} className="max-w-48 truncate px-2 py-1.5 whitespace-nowrap">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
