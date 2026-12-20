import { z } from "zod";

const About = z.object({ ref: z.object({ id: z.string() }) });
const Created = About.extend({ title: z.string(), at: z.string() });
const Removed = About.extend({ ids: z.array(z.string()) });

export interface Reminder {
  id: string;
  title: string;
  at: string;
  ref: string;
}

/** the exports of the reminders module, kept in memory */
export function fakeReminders() {
  const state: { absent: boolean; open: Reminder[] } = { absent: false, open: [] };

  const call = (fn: string, args: unknown): unknown => {
    if (state.absent) throw new Error("MODULE_NOT_AVAILABLE");
    if (fn === "createFor") {
      const { ref, title, at } = Created.parse(args);
      const reminder = { id: crypto.randomUUID(), title, at, ref: ref.id };
      state.open.push(reminder);
      return { id: reminder.id };
    }
    if (fn === "removeAbout") {
      const { ids } = Removed.parse(args);
      state.open = state.open.filter((item) => !ids.includes(item.id));
      return { ids };
    }
    throw new Error(`no export ${fn}`);
  };

  return { state, call };
}
