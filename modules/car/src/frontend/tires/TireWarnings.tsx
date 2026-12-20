import { NoteBox } from "@mosaic/ui/components/note-box";
import type { TireSetView } from "../../shared/contract.ts";

export function TireWarnings({ warnings }: { warnings: TireSetView["warnings"] }) {
  return warnings.map((warning) => (
    <NoteBox
      key={warning.text}
      tone="warn"
      {...(warning.level === "danger" && { className: "text-danger" })}
    >
      {warning.text}
    </NoteBox>
  ));
}
