"use server";

import { redirect } from "next/navigation";
import { currentUser, endSession, requireAdmin, startSession } from "./auth.ts";
import { db } from "./db.ts";
import { getJob } from "./jobs.ts";
import { COLLARS, TYPES, WORKPLACES } from "./options.ts";
import { checkPassword, hashPassword, MIN_PASSWORD } from "./password.ts";

export type FormState = { error?: string };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/* ---------- accounts ---------- */

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!name || name.length > 60) return { error: "Enter your name, up to 60 characters." };
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < MIN_PASSWORD || password.length > 200)
    return { error: `Use a password of at least ${MIN_PASSWORD} characters.` };

  const result = db()
    .prepare("INSERT INTO users (email, name, password) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING")
    .run(email, name, await hashPassword(password));
  if (!result.changes) return { error: "That email already has an account. Log in instead." };

  await startSession(Number(result.lastInsertRowid));
  redirect("/dashboard");
}

// Slows password guessing. Held in memory: enough for the single server a SQLite app runs on.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; until: number }>();

function tooManyAttempts(email: string) {
  const now = Date.now();
  if (attempts.size > 5000) for (const [key, a] of attempts) if (a.until < now) attempts.delete(key);
  const entry = attempts.get(email);
  if (!entry || entry.until < now) {
    attempts.set(email, { count: 1, until: now + WINDOW_MS });
    return false;
  }
  return ++entry.count > MAX_ATTEMPTS;
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (tooManyAttempts(email)) return { error: "Too many attempts. Wait 15 minutes, then try again." };

  const user = db().prepare("SELECT id, password, is_admin FROM users WHERE email = ?").get(email);
  // Hash even when there is no such user, so response time does not reveal who has an account.
  const ok = await checkPassword(password, user ? String(user.password) : "none:");
  if (!user || !ok) return { error: "Email or password is wrong." };

  attempts.delete(email);
  await startSession(Number(user.id));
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
  const steps = form.getAll("step").map((s) => String(s).trim()).filter(Boolean);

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
      title, summary, description, collar, type, workplace, degree === "yes" ? 1 : 0, certifications,
      payMin, payMax, locations.join(", "), JSON.stringify(steps),
    ],
  } as const;
}

export async function saveJob(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "You have been logged out. Log in from another tab, then submit again." };

  const parsed = readJob(form);
  if ("error" in parsed) return { error: parsed.error };

  const id = text(form, "id");
  if (id) {
    const job = getJob(id);
    if (!job || job.user_id !== user.id) return { error: "This entry is not yours to edit." };
    db()
      .prepare(
        `UPDATE jobs SET title = ?, summary = ?, description = ?, collar = ?, type = ?, workplace = ?, degree = ?,
           certifications = ?, pay_min = ?, pay_max = ?, locations = ?, steps = ?,
           status = 'pending', version = version + 1, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .run(...parsed.values, Date.now(), job.id, user.id);
  } else {
    db()
      .prepare(
        `INSERT INTO jobs (title, summary, description, collar, type, workplace, degree, certifications,
           pay_min, pay_max, locations, steps, updated_at, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(...parsed.values, Date.now(), user.id);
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

  const result = db()
    .prepare("UPDATE jobs SET status = ?, admin_comment = ?, updated_at = ? WHERE id = ? AND version = ?")
    .run(
      decision === "approve" ? "approved" : "rejected",
      decision === "reject" ? comment : "",
      Date.now(),
      Number(text(form, "id")),
      Number(text(form, "version")),
    );
  if (!result.changes) return { error: "The contributor changed this entry after you opened it. Reload and read it again." };
  redirect("/admin");
}
