import { startModuleDatabase } from "@mosaic/sdk/testing";
import { Pool } from "pg";

export interface Database {
  pool: Pool;
  stop(): Promise<void>;
}

/** a real Postgres 18 with the migrations of the package in a schema of its own, as the hub does it */
export async function startDatabase(): Promise<Database> {
  const database = await startModuleDatabase({
    slug: "screentime",
    migrations: new URL("../../migrations/", import.meta.url),
  });
  const pool = new Pool({
    connectionString: database.url,
    options: `-c search_path=${database.schema}`,
  });
  return {
    pool,
    stop: async () => {
      await pool.end();
      await database.stop();
    },
  };
}
