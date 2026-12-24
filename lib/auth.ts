import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "./db.ts";

const COOKIE = "session";
const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export type User = { id: number; name: string; email: string; is_admin: number };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = Date.now() + LIFETIME_MS;
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(hashToken(token), userId, expires);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = db()
    .prepare(
      `SELECT u.id, u.name, u.email, u.is_admin FROM sessions s
       JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(hashToken(token), Date.now());
  return (user as User | undefined) ?? null;
});

export async function requireUser() {
  return (await currentUser()) ?? redirect("/login");
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.is_admin) notFound();
  return user;
}
