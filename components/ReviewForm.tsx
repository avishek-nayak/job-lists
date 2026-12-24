"use client";

import { reviewJob } from "@/lib/actions";
import type { Job } from "@/lib/jobs";
import { useFormAction } from "./useFormAction";

export function ReviewForm({ job }: { job: Job }) {
  const { error, onSubmit, pending } = useFormAction(reviewJob);
  return (
    <form className="form review" method="post" onSubmit={onSubmit}>
      <h2>Your decision</h2>
      <input type="hidden" name="id" value={job.id} />
      <input type="hidden" name="version" value={job.version} />
      <label>
        Comment for the contributor
        <small>Needed when you reject. Say what to fix.</small>
        <textarea name="comment" rows={3} maxLength={2000} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="buttons">
        {job.status !== "approved" && <button className="btn" name="decision" value="approve" disabled={pending}>Approve</button>}
        <button className="btn danger" name="decision" value="reject" disabled={pending}>Reject with comment</button>
      </div>
    </form>
  );
}
