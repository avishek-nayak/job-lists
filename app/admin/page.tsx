import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { jobsByStatus, statusCounts } from "@/lib/jobs";
import { STATUS_LABELS, type Status } from "@/lib/options";

export const metadata = { title: "Review" };

export default async function Admin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status: asked } = await searchParams;
  const status: Status = asked === "approved" || asked === "rejected" ? asked : "pending";
  const [counts, jobs] = await Promise.all([statusCounts(), jobsByStatus(status)]);

  return (
    <>
      <div className="pagehead"><h1>Review entries</h1></div>
      <nav className="tabs" aria-label="Entry status">
        {(Object.keys(STATUS_LABELS) as Status[]).map((s) => (
          <Link key={s} href={`/admin?status=${s}`} aria-current={s === status ? "page" : undefined}>
            {STATUS_LABELS[s]} ({counts[s]})
          </Link>
        ))}
      </nav>
      {jobs.length ? (
        <ul className="rows">
          {jobs.map((job) => (
            <li key={job.id}>
              <div>
                <h2><Link href={`/admin/${job.id}`}>{job.title}</Link></h2>
                <span>{job.starter ? "Starter entry" : `From ${job.contributor}`}</span>
              </div>
              <p>{job.summary}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <h2>{status === "pending" ? "Nothing is waiting for review" : "No entries here"}</h2>
          <p>{status === "pending" ? "New and resubmitted entries show up here." : "Entries move here after you review them."}</p>
        </div>
      )}
    </>
  );
}
