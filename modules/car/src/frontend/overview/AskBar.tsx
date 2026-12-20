import { useAction, useT } from "@mosaic/sdk/frontend";
import { Camera, Microphone, Sparkle } from "@phosphor-icons/react";

/** one line that leads to the assistant with the car already named */
export function AskBar({ car }: { car: string }) {
  const t = useT();
  const { run } = useAction();
  return (
    <button
      type="button"
      onClick={() => void run({ ask: t("add.ask", { car }) })}
      className="bg-surface-warm border-border hover:bg-track rounded-card focus-visible:ring-ring flex min-h-13 cursor-pointer items-center gap-3 border px-4 text-left outline-none focus-visible:ring-2"
    >
      <Sparkle weight="fill" className="text-accent-text size-5 shrink-0" aria-hidden="true" />
      <span className="text-muted-foreground min-w-0 flex-1 truncate text-sm">
        {t("overview.ask")}
      </span>
      <Camera weight="duotone" className="text-meta size-5 shrink-0" aria-hidden="true" />
      <Microphone weight="duotone" className="text-meta size-5 shrink-0" aria-hidden="true" />
    </button>
  );
}
