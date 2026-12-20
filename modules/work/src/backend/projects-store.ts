import type { Kysely } from "kysely";
import type { WorkDb } from "./work-db.ts";

export interface Project {
  id: string;
  name: string;
  archived: boolean;
}

export const sameName = (left: string, right: string): boolean =>
  left.toLocaleLowerCase() === right.toLocaleLowerCase();

export function createProjectsStore(db: Kysely<WorkDb>) {
  const list = (userId: string): Promise<Project[]> =>
    db
      .selectFrom("project")
      .select(["id", "name", "archived"])
      .where("user_id", "=", userId)
      .orderBy("archived")
      .orderBy("name")
      .execute();

  // an owner has tens of projects, so names are matched here and not by a pattern in SQL
  const byName = async (userId: string, name: string): Promise<Project | null> =>
    (await list(userId)).find((project) => sameName(project.name, name)) ?? null;

  const update = async (
    userId: string,
    id: string,
    patch: Partial<Pick<Project, "name" | "archived">>,
  ): Promise<void> => {
    await db
      .updateTable("project")
      .set(patch)
      .where("user_id", "=", userId)
      .where("id", "=", id)
      .execute();
  };

  /** The project of this name, made on first use; work on an archived one brings it back */
  const use = async (userId: string, name: string): Promise<string> => {
    const found = await byName(userId, name);
    if (found) {
      if (found.archived) await update(userId, found.id, { archived: false });
      return found.id;
    }
    const made = await db
      .insertInto("project")
      .values({ user_id: userId, name })
      .onConflict((conflict) => conflict.doNothing())
      .returning("id")
      .executeTakeFirst();
    // a second call at the same moment made it first
    const id = made?.id ?? (await byName(userId, name))?.id;
    if (id === undefined) throw new Error("The project was not written, try again");
    return id;
  };

  return { list, byName, update, use };
}

export type ProjectsStore = ReturnType<typeof createProjectsStore>;
