import Link from "next/link";
import { notFound } from "next/navigation";
import { JobDetail } from "@/components/JobDetail";
import { ReviewForm } from "@/components/ReviewForm";
import { requireAdmin } from "@/lib/auth";
import { getJob } from "@/lib/jobs";

export const metadata = { title: "Review entry" };

export default async function ReviewJob({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const job = (await getJob((await params).id)) ?? notFound();
  return (
    <>
      <p className="back"><Link href="/admin">All entries to review</Link></p>
      {job.admin_comment && (
        <p className="comment">
          <strong>{job.status === "pending" ? "Resubmitted after this comment" : "Rejected with this comment"}</strong>
          {job.admin_comment}
        </p>
      )}
      <JobDetail job={job} />
      <ReviewForm key={job.version} job={job} />
    </>
  );
}
