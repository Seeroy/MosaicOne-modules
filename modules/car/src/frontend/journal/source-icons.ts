import {
  Camera,
  ChatCircle,
  type Icon,
  Microphone,
  ShieldCheck,
} from "@phosphor-icons/react";
import type { EntryView } from "../../shared/contract.ts";

/** where a record came from, the typed ones carry no mark */
export const SOURCE_ICONS: Record<EntryView["source"], Icon | null> = {
  manual: null,
  chat: ChatCircle,
  photo: Camera,
  voice: Microphone,
  insurance: ShieldCheck,
};
