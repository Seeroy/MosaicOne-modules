import { Camera, ChatText, Microphone, type Icon } from "@phosphor-icons/react";
import type { EntryType, ExpenseCategory } from "../../shared/kinds.ts";

/** what a tile of "new record" opens */
export interface Choice {
  type: EntryType;
  category?: ExpenseCategory;
}

/** the ways to tell the assistant: the words of the tile and of what it says */
export const CHAT_STARTS = [
  { icon: Camera, label: "add.photo", ask: "add.askPhoto" },
  { icon: Microphone, label: "add.voice", ask: "add.askVoice" },
  { icon: ChatText, label: "add.text", ask: "add.askText" },
] as const satisfies ReadonlyArray<{ icon: Icon; label: string; ask: string }>;
