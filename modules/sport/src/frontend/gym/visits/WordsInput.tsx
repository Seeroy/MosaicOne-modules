import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { ArrowRight } from "@phosphor-icons/react";
import type { ReadWords } from "../../../shared/gym/contract.ts";
import { MAX_DESCRIPTION } from "../../../shared/limits.ts";
import { useReadWords } from "../api/use-read-words.ts";
import { errorCodeOf } from "../../common/error-code.ts";
import { ExerciseLines } from "./ExerciseLines.tsx";
import { ReadFailure } from "./ReadFailure.tsx";

/** A workout typed as words and read by code: what was understood is shown before saving */
export function WordsInput({
  words,
  read,
  onWords,
  onRead,
}: {
  words: string;
  read: ReadWords | null;
  onWords: (words: string) => void;
  onRead: (read: ReadWords) => void;
}) {
  const t = useT();
  const reading = useReadWords();
  const send = async (): Promise<void> => {
    if (words.trim() === "" || reading.isPending) return;
    try {
      onRead(await reading.mutateAsync(words.trim()));
    } catch {
      // the failure stays in the mutation and is worded under the field
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Input
          value={words}
          maxLength={MAX_DESCRIPTION}
          // what is being read must stay what was sent
          readOnly={reading.isPending}
          placeholder={t("gym.words.placeholder")}
          aria-label={t("gym.words.label")}
          onChange={(event) => {
            onWords(event.target.value);
            reading.reset();
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.metaKey || event.ctrlKey) return;
            event.preventDefault();
            void send();
          }}
          className="min-w-52 flex-1"
        />
        <Button loading={reading.isPending} disabled={!words.trim()} onClick={() => void send()}>
          {t("gym.words.read")}
          <ArrowRight weight="bold" aria-hidden="true" />
        </Button>
      </div>
      {reading.isError && <ReadFailure code={errorCodeOf(reading.error)} />}
      {read && (
        <div aria-live="polite" className="flex flex-col gap-1">
          <ExerciseLines lines={read.lines} />
          {read.unparsed.length > 0 && (
            <p className="text-warn text-[13px]">
              {t("gym.words.unread", { what: read.unparsed.join("; ") })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
