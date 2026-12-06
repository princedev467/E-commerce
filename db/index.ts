import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let dbInstance: PostgresJsDatabase<typeof schema> | null = null;

/**
 * Lazily creates the Drizzle client so importing this module (for example
 * during `next build`) never requires a live database. The connection is
 * only opened when a query is actually made at request time.
 */
export function getDb(): PostgresJsDatabase<typeof schema> {
  if (dbInstance) return dbInstance;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and add your PostgreSQL connection string."
    );
  }
  const client = postgres(url, { max: 10 });
  dbInstance = drizzle(client, { schema });
  return dbInstance;
}

export { schema };
