import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { FileArrowUp } from "@phosphor-icons/react";
import { useRef } from "react";
import type { AccountView } from "../../shared/contract.ts";
import { Field } from "../common/Field.tsx";
import { AccountSelect } from "../operations/AccountSelect.tsx";

export function FilePicker({
  accounts,
  accountId,
  fileName,
  reading,
  onAccount,
  onFile,
}: {
  accounts: readonly AccountView[];
  accountId: string;
  fileName: string | undefined;
  reading: boolean;
  onAccount: (id: string) => void;
  onFile: (file: File) => void;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  if (accounts.length === 0) {
    return <p className="text-muted-foreground text-sm">{t("import.noAccount")}</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-[13px]">{t("import.about")}</p>
      <div className="flex flex-wrap items-end gap-3">
        <Field label={t("import.account")}>
          {(id) => (
            <AccountSelect id={id} accounts={accounts} value={accountId} onChange={onAccount} />
          )}
        </Field>
        <Button variant="outline" loading={reading} onClick={() => input.current?.click()}>
          <FileArrowUp weight="duotone" aria-hidden="true" />
          {t(fileName ? "import.another" : "import.choose")}
        </Button>
        <input
          ref={input}
          type="file"
          accept=".csv,.xlsx,text/csv"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // so that the same file can be chosen again
            event.target.value = "";
            if (file) onFile(file);
          }}
        />
      </div>
      {fileName && <p className="text-meta truncate font-mono text-xs">{fileName}</p>}
    </div>
  );
}
