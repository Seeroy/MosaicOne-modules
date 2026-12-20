import { Dot } from "./Dot.tsx";

export function Legend({ items }: { items: ReadonlyArray<{ name: string; fill: string }> }) {
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {items.map((item) => (
        <li key={item.name} className="flex items-center gap-1.5">
          <Dot fill={item.fill} />
          {item.name}
        </li>
      ))}
    </ul>
  );
}
