import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { Column, type ColumnData } from "./Column.tsx";

/** columns on one scale from zero, each can be picked, with an optional dashed average */
export function Columns({
  columns,
  label,
  average,
  selected,
  onSelect,
}: {
  columns: readonly ColumnData[];
  label: string;
  average?: number | undefined;
  selected: string | undefined;
  onSelect: (key: string) => void;
}) {
  const top = Math.max(...columns.map((column) => column.total), average ?? 0, 1);
  return (
    <figure aria-label={label} className="relative">
      <ChartReadout label={label} marks={columns} keys="marks" scrub={false}>
        <ol className="flex items-end gap-1 overflow-x-auto">
          {columns.map((column) => (
            <Column
              key={column.key}
              column={column}
              top={top}
              selected={selected === column.key}
              onSelect={onSelect}
            />
          ))}
        </ol>
      </ChartReadout>
      {average !== undefined && average > 0 && (
        <span
          aria-hidden="true"
          className="border-foreground pointer-events-none absolute inset-x-0 border-t border-dashed opacity-50"
          style={{ top: `${(1 - average / top) * 10}rem` }}
        />
      )}
    </figure>
  );
}
