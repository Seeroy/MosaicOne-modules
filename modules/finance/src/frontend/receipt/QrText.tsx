import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { useState } from "react";
import { MAX_QR } from "../../shared/limits.ts";
import { Field } from "../common/Field.tsx";

/** For a code scanned with the camera of the phone, which gives its text */
export function QrText({ busy, onText }: { busy: boolean; onText: (text: string) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const ready = text.trim().length >= 10;
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !busy) onText(text.trim());
      }}
    >
      <Field label={t("receipt.text")}>
        {(id) => (
          <Input
            id={id}
            value={text}
            maxLength={MAX_QR}
            placeholder="t=...&s=...&fn=...&i=...&fp=..."
            autoComplete="off"
            onChange={(event) => setText(event.target.value)}
            className="font-mono"
          />
        )}
      </Field>
      <Button type="submit" variant="outline" disabled={!ready || busy}>
        {t("receipt.parse")}
      </Button>
    </form>
  );
}
