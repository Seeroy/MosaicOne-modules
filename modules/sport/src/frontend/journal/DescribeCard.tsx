import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Input } from "@mosaic/ui/components/ui/input";
import { ArrowRight, MagicWand } from "@phosphor-icons/react";
import { type FormEvent, useState } from "react";
import { MAX_DESCRIPTION } from "../../shared/limits.ts";
import { useDescribe } from "../api/use-describe.ts";
import { errorCodeOf } from "../common/error-code.ts";
import type { Opened } from "../workout/opened.ts";
import { DescribeFailure } from "./DescribeFailure.tsx";

/** A workout told in words: what is read from it opens as a form, to be checked and saved */
export function DescribeCard({ onRead }: { onRead: (opened: Opened) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const describe = useDescribe();
  const read = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!text.trim() || describe.isPending) return;
    try {
      const found = await describe.mutateAsync(text.trim());
      onRead({ kind: "new", fields: found.workout, unread: found.unparsed });
      setText("");
    } catch {
      // the failure stays in the mutation and is worded under the field
    }
  };
  return (
    <Card className="gap-2 p-4">
      <form onSubmit={(event) => void read(event)} className="flex flex-wrap items-center gap-2">
        <MagicWand weight="duotone" className="text-accent-text size-5" aria-hidden="true" />
        <Input
          value={text}
          maxLength={MAX_DESCRIPTION}
          readOnly={describe.isPending}
          placeholder={t("describe.placeholder")}
          aria-label={t("describe.label")}
          onChange={(event) => {
            setText(event.target.value);
            describe.reset();
          }}
          className="min-w-52 flex-1"
        />
        <Button
          type="submit"
          variant="secondary"
          loading={describe.isPending}
          disabled={!text.trim()}
        >
          {t("describe.read")}
          <ArrowRight weight="bold" aria-hidden="true" />
        </Button>
      </form>
      {describe.isError && (
        <DescribeFailure
          unread={errorCodeOf(describe.error) === "SPORT_NOT_UNDERSTOOD"}
          onForm={() => onRead({ kind: "new", fields: { note: text.trim() } })}
        />
      )}
    </Card>
  );
}
