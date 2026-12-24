"use server";

import { redirect } from "next/navigation";
import { currentUser, endSession, requireAdmin, startSession } from "./auth.ts";
import { query } from "./db.ts";
import { isId } from "./jobs.ts";
import { COLLARS, TYPES, WORKPLACES } from "./options.ts";
import { checkPassword, hashPassword, MIN_PASSWORD } from "./password.ts";

export type FormState = { error?: string };

// Postgres text cannot hold null characters.
const clean = (value: unknown) => String(value ?? "").replaceAll("\0", "");
const text = (form: FormData, key: string) => clean(form.get(key)).trim();

/* ---------- accounts ---------- */

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!name || name.length > 60) return { error: "Enter your name, up to 60 characters." };
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < MIN_PASSWORD || password.length > 200)
    return { error: `Use a password of at least ${MIN_PASSWORD} characters.` };

  const { rows } = await query<{ id: number }>(
    "INSERT INTO users (email, name, password) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id",
    [email, name, await hashPassword(password)],
  );
  if (!rows.length) return { error: "That email already has an account. Log in instead." };

  await startSession(rows[0].id);
  redirect("/dashboard");
}

const MAX_ATTEMPTS = 10;

async function tooManyAttempts(email: string) {
  const { rows } = await query<{ count: number }>(
    `INSERT INTO login_attempts AS a (email, count, resets_at) VALUES ($1, 1, now() + interval '15 minutes')
     ON CONFLICT (email) DO UPDATE SET
       count = CASE WHEN a.resets_at < now() THEN 1 ELSE a.count + 1 END,
       resets_at = CASE WHEN a.resets_at < now() THEN excluded.resets_at ELSE a.resets_at END
     RETURNING count`,
    [email],
  );
  return rows[0].count > MAX_ATTEMPTS;
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (await tooManyAttempts(email)) return { error: "Too many attempts. Wait 15 minutes, then try again." };

  const { rows } = await query<{ id: number; password: string; is_admin: boolean }>(
    "SELECT id, password, is_admin FROM users WHERE email = $1",
    [email],
  );
  const user = rows[0];
  // Hash even when there is no such user, so response time does not reveal who has an account.
  const ok = await checkPassword(password, user ? user.password : "none:");
  if (!user || !ok) return { error: "Email or password is wrong." };

  // Also drops old counters, so the table stays small.
  await query("DELETE FROM login_attempts WHERE email = $1 OR resets_at < now()", [email]);
  await startSession(user.id);
  redirect(user.is_admin ? "/admin" : "/dashboard");
}

export async function logOut() {
  await endSession();
  redirect("/");
}

/* ---------- entries ---------- */

function readJob(form: FormData) {
  const title = text(form, "title");
  const summary = text(form, "summary");
  const description = text(form, "description");
  const collar = text(form, "collar");
  const type = text(form, "type");
  const workplace = text(form, "workplace");
  const degree = text(form, "degree");
  const needsCert = text(form, "cert");
  const certifications = needsCert === "yes" ? text(form, "certifications") : "";
  const payMin = Number(text(form, "pay_min"));
  const payMax = Number(text(form, "pay_max"));
  const steps = form.getAll("step").map((s) => clean(s).trim()).filter(Boolean);

  // Tidy capitals so "surat" and "Surat" become one filter option.
  const places = new Map<string, string>();
  for (const raw of text(form, "locations").split(",")) {
    const place = raw.trim().replace(/\s+/g, " ");
    if (place) places.set(place.toLowerCase(), place.replace(/(^|[\s-])\p{Ll}/gu, (c) => c.toUpperCase()));
  }
  const locations = [...places.values()];

  const fail = (error: string) => ({ error }) as const;
  if (title.length < 3 || title.length > 80) return fail("Give the job a title of 3 to 80 characters.");
  if (!summary || summary.length > 160) return fail("Describe the job in one line, up to 160 characters.");
  if (description.length < 30 || description.length > 5000)
    return fail("Say what the work is like, in 30 to 5,000 characters.");
  if (!Object.hasOwn(COLLARS, collar)) return fail("Choose white collar or blue collar.");
  if (!(TYPES as readonly string[]).includes(type)) return fail("Choose a type of work.");
  if (!Object.hasOwn(WORKPLACES, workplace)) return fail("Choose where the work happens.");
  if (!["yes", "no"].includes(degree)) return fail("Say whether a degree is needed.");
  if (!["yes", "no"].includes(needsCert)) return fail("Say whether a certification is needed.");
  if (needsCert === "yes" && !certifications) return fail("Name the certification that is needed.");
  if (certifications.length > 300) return fail("Keep certifications under 300 characters.");
  if (![payMin, payMax].every((n) => Number.isInteger(n) && n > 0 && n <= 100_000_000))
    return fail("Enter monthly pay as whole rupees, such as 25000.");
  if (payMin > payMax) return fail("The lowest pay is more than the highest pay. Swap them.");
  if (!locations.length || locations.length > 15 || locations.some((l) => l.length > 50))
    return fail("List 1 to 15 cities or states, separated by commas.");
  if (!steps.length || steps.length > 15 || steps.some((s) => s.length > 1000))
    return fail("Add 1 to 15 steps on how you got the job, up to 1,000 characters each.");

  return {
    values: [
      title, summary, description, collar, type, workplace, degree === "yes", certifications,
      payMin, payMax, locations.join(", "), JSON.stringify(steps),
    ],
  };
}

export async function saveJob(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "You have been logged out. Log in from another tab, then submit again." };

  const parsed = readJob(form);
  if ("error" in parsed) return { error: parsed.error };

  const id = text(form, "id");
  if (id) {
    const { changed } = isId(id)
      ? await query(
          `UPDATE jobs SET title = $1, summary = $2, description = $3, collar = $4, type = $5, workplace = $6,
             degree = $7, certifications = $8, pay_min = $9, pay_max = $10, locations = $11, steps = $12,
             status = 'pending', version = version + 1, updated_at = now()
           WHERE id = $13 AND user_id = $14`,
          [...parsed.values, id, user.id],
        )
      : { changed: 0 };
    if (!changed) return { error: "This entry is not yours to edit." };
  } else {
    await query(
      `INSERT INTO jobs (title, summary, description, collar, type, workplace, degree, certifications,
         pay_min, pay_max, locations, steps, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [...parsed.values, user.id],
    );
  }
  redirect("/dashboard?sent=1");
}

export async function reviewJob(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();

  const decision = text(form, "decision");
  const comment = text(form, "comment");
  if (decision !== "approve" && decision !== "reject") return { error: "Choose approve or reject." };
  if (decision === "reject" && !comment) return { error: "Write a comment saying what to fix before you reject." };
  if (comment.length > 2000) return { error: "Keep the comment under 2,000 characters." };

  const id = text(form, "id");
  const version = text(form, "version");
  if (!isId(id) || !isId(version)) return { error: "This entry could not be found." };

  const { changed } = await query(
    "UPDATE jobs SET status = $1, admin_comment = $2, updated_at = now() WHERE id = $3 AND version = $4",
    [decision === "approve" ? "approved" : "rejected", decision === "reject" ? comment : "", id, version],
  );
  if (!changed) return { error: "The contributor changed this entry after you opened it. Reload and read it again." };
  redirect("/admin");
}
