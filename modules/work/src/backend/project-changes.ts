import type { OwnerContext } from "@mosaic/sdk";
import { z } from "zod";
import type { Announce } from "./changes.ts";
import { ProjectNameTaken, ProjectNotFound } from "./errors.ts";
import type { Memory } from "./memory.ts";
import { type Project, type ProjectsStore, sameName } from "./projects-store.ts";

export interface ProjectInput {
  project: string;
  name?: string | undefined;
  archived?: boolean | undefined;
}

const Before = z.object({ id: z.string(), name: z.string(), archived: z.boolean() });

export function createProjectChanges(projects: ProjectsStore, memory: Memory, announce: Announce) {
  const change = async (who: OwnerContext, input: ProjectInput): Promise<Project> => {
    const found = await projects.byName(who.userId, input.project);
    if (!found) throw new ProjectNotFound(input.project);
    const { name } = input;
    if (name !== undefined && !sameName(name, found.name)) {
      if (await projects.byName(who.userId, name)) throw new ProjectNameTaken(name);
    }
    const patch = {
      ...(name !== undefined && { name }),
      ...(input.archived !== undefined && { archived: input.archived }),
    };
    if (Object.keys(patch).length > 0) await projects.update(who.userId, found.id, patch);
    await memory.keep(who.userId, "project", input, { ...found });
    await announce(who);
    return { ...found, ...patch };
  };

  const undo = async (who: OwnerContext, input: ProjectInput): Promise<boolean> => {
    const before = await memory.take(who.userId, "project", input, Before);
    if (!before) return false;
    await projects.update(who.userId, before.id, { name: before.name, archived: before.archived });
    await announce(who);
    return true;
  };

  return { change, undo };
}

export type ProjectChanges = ReturnType<typeof createProjectChanges>;
