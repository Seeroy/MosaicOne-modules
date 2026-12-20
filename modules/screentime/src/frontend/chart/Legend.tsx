import { Dot } from "../common/Dot.tsx";
import type { Series } from "../common/series.ts";

export function Legend({ items }: { items: readonly Series[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {items.map((item) => (
        <li key={item.key} className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <Dot fill={item.fill} />
          {item.name}
        </li>
      ))}
    </ul>
  );
}
