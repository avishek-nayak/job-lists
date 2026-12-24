// Prepares the database. Runs before every Vercel build, and is safe to repeat:
//   1. creates any missing tables
//   2. adds the starter entries if the directory has no jobs at all
//   3. makes ADMIN_EMAIL an admin whose password is ADMIN_PASSWORD, when both are set
import { readFileSync } from "node:fs";
import { pool } from "../lib/db.ts";
import { hashPassword, MIN_PASSWORD } from "../lib/password.ts";
import { addStarterJobs } from "./starter-jobs.ts";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (Boolean(email) !== Boolean(password)) throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD, or neither.");
if (email && !email.includes("@")) throw new Error("ADMIN_EMAIL is not an email address.");
if (password && password.length < MIN_PASSWORD)
  throw new Error(`ADMIN_PASSWORD needs at least ${MIN_PASSWORD} characters.`);

const client = await pool().connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(726001)"); // two builds at once take turns
  await client.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));

  if (!(await client.query("SELECT 1 FROM jobs LIMIT 1")).rowCount)
    console.log(`Added ${await addStarterJobs(client)} starter entries.`);

  if (email && password) {
    const { rows } = await client.query(
      `INSERT INTO users (email, name, password, is_admin) VALUES ($1, 'Admin', $2, TRUE)
       ON CONFLICT (email) DO UPDATE SET password = excluded.password, is_admin = TRUE RETURNING id`,
      [email, await hashPassword(password)],
    );
    // If someone else had signed up with this address, they are logged out here.
    await client.query("DELETE FROM sessions WHERE user_id = $1", [rows[0].id]);
    console.log("Admin account is ready.");
  }
  await client.query("COMMIT");
  console.log("Database is ready.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool().end();
}
