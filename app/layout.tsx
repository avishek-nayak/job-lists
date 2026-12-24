import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/anek-latin/standard.css";
import "./globals.css";
import { logOut } from "@/lib/actions";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Job Lists: work you don’t know exists", template: "%s | Job Lists" },
  description: "A directory of the work people do in India: what it pays, where it is, and how they got in.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en-IN">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="bar">
          <Link className="logo" href="/">Job Lists</Link>
          <nav>
            {user ? (
              <>
                {user.is_admin ? <Link href="/admin">Review</Link> : null}
                <Link href="/dashboard">My entries</Link>
                <form action={logOut}><button className="linklike">Log out</button></form>
              </>
            ) : (
              <Link href="/login">Log in</Link>
            )}
            <Link className="btn" href={user ? "/dashboard/new" : "/signup"}>Add a job</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
