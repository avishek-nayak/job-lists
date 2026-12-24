"use client";

import Link from "next/link";
import { logIn, signUp } from "@/lib/actions";
import { useFormAction } from "./useFormAction";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isNew = mode === "signup";
  const { error, onSubmit, pending } = useFormAction(isNew ? signUp : logIn);
  return (
    <form className="form narrow" method="post" onSubmit={onSubmit}>
      <h1>{isNew ? "Create an account" : "Log in"}</h1>
      <p>{isNew ? "Then add a job you know from the inside." : "Add jobs and check on your entries."}</p>
      {isNew && (
        <label>
          Your name
          <small>Shown next to the jobs you add.</small>
          <input name="name" autoComplete="name" maxLength={60} required />
        </label>
      )}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>
        Password
        {isNew && <small>At least 8 characters.</small>}
        <input
          name="password" type="password" required minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"}
        />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={pending}>{isNew ? "Create account" : "Log in"}</button>
      <p>{isNew ? <>Have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/signup">Create an account</Link></>}</p>
    </form>
  );
}
