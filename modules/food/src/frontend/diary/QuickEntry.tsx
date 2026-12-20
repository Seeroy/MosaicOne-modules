import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { ArrowRight } from "@phosphor-icons/react";
import { useState } from "react";
import type { MealFields } from "../../shared/input.ts";
import { MAX_TEXT } from "../../shared/limits.ts";
import { usePhrase } from "../api/use-lookup.ts";
import { useFailure } from "../common/use-failure.ts";

/** A line of words counted by code; what it read opens as a form to be checked and saved */
export function QuickEntry({
  date,
  onRead,
}: {
  date: string;
  onRead: (meal: MealFields | null, unknown: string[]) => void;
}) {
  const t = useT();
  const fail = useFailure();
  const [text, setText] = useState("");
  const phrase = usePhrase();
  const read = async (): Promise<void> => {
    try {
      const found = await phrase.mutateAsync({ text, date });
      onRead(found.meal, found.unknown);
      setText("");
    } catch (error: unknown) {
      fail(error);
    }
  };
  return (
    <form
      data-tour="food.add"
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() !== "") void read();
      }}
    >
      <Input
        aria-label={t("quick.label")}
        placeholder={t("quick.placeholder")}
        maxLength={MAX_TEXT}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="outline" loading={phrase.isPending} disabled={!text.trim()}>
        <ArrowRight weight="bold" aria-hidden="true" />
        {t("quick.read")}
      </Button>
    </form>
  );
}
