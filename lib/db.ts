import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

const holder = globalThis as unknown as { jobListsPool?: Pool };

/** Opened on first use, so compiling the app never needs a database. */
export function pool(): Pool {
  if (!holder.jobListsPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set. See README.md.");
    holder.jobListsPool = new Pool({ connectionString, max: 5 });
    attachDatabasePool(holder.jobListsPool); // closes idle connections before Vercel suspends the function
  }
  return holder.jobListsPool;
}

export type Value = string | number | boolean | Date;

/** Returns the rows, plus how many rows a write touched. */
export async function query<Row extends object>(sql: string, values: Value[] = []) {
  const result = await pool().query<Row>(sql, values);
  return { rows: result.rows, changed: result.rowCount ?? 0 };
}
