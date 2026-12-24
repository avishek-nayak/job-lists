import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { jobsByUser } from "@/lib/jobs";
import { STATUS_LABELS } from "@/lib/options";

export const metadata = { title: "My entries" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const user = await requireUser();
  const jobs = await jobsByUser(user.id);
  const { sent } = await searchParams;

  return (
    <>
      <div className="pagehead"><h1>My entries</h1></div>
      {sent && <p className="notice" role="status">Sent for review. It joins the directory once an admin approves it.</p>}
      {jobs.length ? (
        <ul className="rows">
          {jobs.map((job) => (
            <li key={job.id}>
              <div>
                <h2>{job.title}</h2>
                <span className={`status ${job.status}`}>{STATUS_LABELS[job.status]}</span>
              </div>
              {job.status === "rejected" && (
                <p className="comment"><strong>What the admin asked for</strong>{job.admin_comment}</p>
              )}
              <p className="actions">
                <Link href={`/dashboard/${job.id}`}>{job.status === "rejected" ? "Fix and submit again" : "Edit"}</Link>
                {job.status === "approved" && <Link href={`/jobs/${job.id}`}>View in directory</Link>}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <h2>You haven’t added a job yet</h2>
          <p>Write about one you have done: the work, the pay and how you got in. An admin checks it before it goes live.</p>
          <Link className="btn" href="/dashboard/new">Add a job</Link>
        </div>
      )}
    </>
  );
}
