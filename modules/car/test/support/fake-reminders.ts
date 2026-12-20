import type { EntityRef } from "@mosaic/sdk";
import { z } from "zod";

export interface FakeReminder {
  id: string;
  ref: EntityRef;
  text: string;
  at: string;
  past: boolean;
  done: boolean;
}

const Ref = z.object({ module: z.string(), entity: z.string(), id: z.string() });
const About = z.object({ ref: Ref });
const Create = About.extend({ title: z.string(), at: z.string() });
const Remove = About.extend({ ids: z.array(z.string()) });

const about = (ref: EntityRef) => (item: FakeReminder) =>
  item.ref.entity === ref.entity && item.ref.id === ref.id;

/** the exports of mosaic.reminders the module calls, kept in a list */
export function fakeReminders() {
  const held: FakeReminder[] = [];
  const call = async (fn: string, args: unknown): Promise<unknown> => {
    switch (fn) {
      case "listAbout":
        return { reminders: held.filter(about(About.parse(args).ref)) };
      case "createFor": {
        const { ref, title, at } = Create.parse(args);
        const id = crypto.randomUUID();
        held.push({ id, ref, text: title, at, past: false, done: false });
        return { id };
      }
      case "removeAbout": {
        const { ref, ids } = Remove.parse(args);
        for (const item of held.filter(about(ref)).filter((one) => ids.includes(one.id))) {
          held.splice(held.indexOf(item), 1);
        }
        return { ids };
      }
      default:
        throw new Error(`no export ${fn}`);
    }
  };
  return { held, call };
}
