import { useT, useToast } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { SERIES_TONE } from "@mosaic/ui/lib/series";
import { cn } from "@mosaic/ui/lib/utils";
import { Check, Trash, UploadSimple } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { ICONS, type IconKey, TONES } from "../catalog.ts";
import { ICON_OF } from "./icons.ts";
import { shrink } from "./shrink.ts";

export interface Look {
  icon: IconKey | null;
  tone: number | null;
  logo: string | null;
}

/** an icon of the set, a colour and an own picture: what a subscription looks like in the list */
export function Appearance({ value, onChange }: { value: Look; onChange: (look: Look) => void }) {
  const t = useT();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-3 p-4">
      <div
        role="radiogroup"
        aria-label={t("look.icon")}
        className="grid grid-cols-8 gap-1.5 sm:grid-cols-10"
      >
        {ICONS.map((key) => {
          const Glyph = ICON_OF[key];
          const on = value.icon === key && value.logo === null;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={key}
              onClick={() => onChange({ ...value, icon: key, logo: null })}
              className={cn(
                "text-muted-foreground hover:bg-track focus-visible:ring-ring grid aspect-square cursor-pointer place-items-center rounded-[10px] outline-none focus-visible:ring-2",
                on && "bg-accent-soft text-accent-text",
              )}
            >
              <Glyph weight="duotone" className="size-5" />
            </button>
          );
        })}
      </div>
      <div
        role="radiogroup"
        aria-label={t("look.tone")}
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="radio"
          aria-checked={value.tone === null}
          onClick={() => onChange({ ...value, tone: null })}
          className={cn(
            "border-border-strong text-muted-foreground focus-visible:ring-ring h-7 cursor-pointer rounded-full border px-3 text-xs outline-none focus-visible:ring-2",
            value.tone === null && "bg-foreground text-background",
          )}
        >
          {t("look.auto")}
        </button>
        {TONES.map((tone) => (
          <button
            key={tone}
            type="button"
            role="radio"
            aria-checked={value.tone === tone}
            aria-label={t("look.toneN", { n: tone })}
            onClick={() => onChange({ ...value, tone })}
            className={cn(
              "focus-visible:ring-ring grid size-7 cursor-pointer place-items-center rounded-full bg-(--tone) text-white outline-none focus-visible:ring-2",
              SERIES_TONE[tone],
            )}
          >
            {value.tone === tone && <Check weight="bold" className="size-4" />}
          </button>
        ))}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const [picked] = event.target.files ?? [];
          event.target.value = "";
          if (!picked) return;
          setBusy(true);
          shrink(picked)
            .then((logo) => onChange({ ...value, logo }))
            .catch((error: unknown) => toast.fail(error))
            .finally(() => setBusy(false));
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" loading={busy} onClick={() => file.current?.click()}>
          <UploadSimple />
          {t("look.upload")}
        </Button>
        {(value.logo || value.icon || value.tone) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ icon: null, tone: null, logo: null })}
          >
            <Trash />
            {t("look.reset")}
          </Button>
        )}
      </div>
    </div>
  );
}
