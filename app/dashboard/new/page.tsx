import { JobForm } from "@/components/JobForm";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Add a job" };

export default async function NewJob() {
  await requireUser();
  return (
    <>
      <div className="pagehead"><h1>Add a job</h1></div>
      <JobForm />
    </>
  );
}
