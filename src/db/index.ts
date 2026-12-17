import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type DB = NodePgDatabase<typeof schema>;
const globalForDb = globalThis as unknown as { fittrackDb?: DB };

export function getDb(): DB {
  if (!globalForDb.fittrackDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    // Neon's pooled connection string works with the standard pg driver (and so does local Postgres).
    const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
    pool.on("error", (e) => console.error("Postgres pool error", e.message));
    globalForDb.fittrackDb = drizzle(pool, { schema });
  }
  return globalForDb.fittrackDb;
}

export { schema };
