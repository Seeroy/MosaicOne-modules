import type { ReactNode } from "react";

export function FoodList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-meta font-mono text-[11px] uppercase">{title}</h3>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}
