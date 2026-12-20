import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Input } from "@mosaic/ui/components/ui/input";
import { ArrowRight, PencilLine } from "@phosphor-icons/react";
import { useState } from "react";
import type { OperationDraft } from "../../shared/contract.ts";
import { MAX_QR } from "../../shared/limits.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { useReadPhrase } from "../api/use-readers.ts";
import { ReadFailure } from "../common/ReadFailure.tsx";
import { callOfDraft } from "../operations/operation-draft.ts";

/** One line for money: what the rules are sure of is written at once, with Undo, the rest opens the form */
export function QuickEntry({ onReview }: { onReview: (draft: OperationDraft) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const reading = useReadPhrase();
  const { act, busy } = useFinanceAction();

  const send = async (): Promise<void> => {
    if (text.trim() === "" || reading.isPending || busy) return;
    const read = await reading.mutateAsync(text.trim()).catch(() => null);
    if (!read) return;
    const call = read.plain ? callOfDraft(read.draft) : null;
    if (!call) {
      setText("");
      onReview(read.draft);
      return;
    }
    if (await act(call.tool, call.input)) setText("");
  };

  return (
    <Card className="gap-2 p-3">
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <PencilLine
          weight="duotone"
          className="text-accent-text ml-1 size-5 shrink-0"
          aria-hidden="true"
        />
        <Input
          value={text}
          maxLength={MAX_QR}
          placeholder={t("quick.placeholder")}
          aria-label={t("quick.label")}
          enterKeyHint="send"
          autoComplete="off"
          onChange={(event) => {
            setText(event.target.value);
            reading.reset();
          }}
          className="min-w-0 flex-1 font-mono"
        />
        <Button
          type="submit"
          variant="primary"
          size="icon"
          className="pointer-coarse:size-11"
          aria-label={t("quick.send")}
          loading={reading.isPending || busy}
          disabled={text.trim() === ""}
        >
          <ArrowRight weight="bold" />
        </Button>
      </form>
      <p className="text-meta px-1 text-xs">{t("quick.hint")}</p>
      {reading.isError && <ReadFailure error={reading.error} />}
    </Card>
  );
}
