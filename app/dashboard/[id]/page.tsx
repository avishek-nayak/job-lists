import { notFound } from "next/navigation";
import { JobForm } from "@/components/JobForm";
import { requireUser } from "@/lib/auth";
import { getJob } from "@/lib/jobs";

export const metadata = { title: "Edit entry" };

export default async function EditJob({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const job = await getJob((await params).id);
  if (!job || job.user_id !== user.id) notFound();
  return (
    <>
      <div className="pagehead"><h1>Edit {job.title}</h1></div>
      {job.status === "rejected" && (
        <p className="comment"><strong>What the admin asked for</strong>{job.admin_comment}</p>
      )}
      {job.status === "approved" && (
        <p className="notice">Saving changes takes this entry out of the directory until an admin approves it again.</p>
      )}
      <JobForm job={job} />
    </>
  );
}
