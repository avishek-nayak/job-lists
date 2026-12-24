import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JobDetail } from "@/components/JobDetail";
import { getJob } from "@/lib/jobs";

type Props = { params: Promise<{ id: string }> };

async function publicJob(params: Props["params"]) {
  const job = await getJob((await params).id);
  return job?.status === "approved" ? job : notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await publicJob(params);
  return { title: job.title, description: job.summary };
}

export default async function JobPage({ params }: Props) {
  return (
    <>
      <p className="back"><Link href="/">All jobs</Link></p>
      <JobDetail job={await publicJob(params)} />
    </>
  );
}
