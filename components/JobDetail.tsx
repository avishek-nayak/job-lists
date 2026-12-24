import type { Job } from "@/lib/jobs";
import { COLLARS, formatPay, WORKPLACES } from "@/lib/options";

export function JobDetail({ job }: { job: Job }) {
  return (
    <article className="job">
      <header className={`jobhead ${job.workplace}`}>
        <h1>{job.title}</h1>
        <p>{job.summary}</p>
      </header>
      <div className="jobbody">
        <dl className="facts">
          <div><dt>Monthly pay</dt><dd className="pay">{job.starter ? "About " : ""}{formatPay(job.pay_min, job.pay_max)}</dd></div>
          <div><dt>Where it’s common</dt><dd>{job.locations}</dd></div>
          <div><dt>Workplace</dt><dd>{WORKPLACES[job.workplace]}</dd></div>
          <div><dt>Type of work</dt><dd>{job.type}, {COLLARS[job.collar].toLowerCase()}</dd></div>
          <div><dt>Degree</dt><dd>{job.degree ? "Needed" : "Not needed"}</dd></div>
          <div><dt>Certifications</dt><dd>{job.certifications || "None needed"}</dd></div>
        </dl>
        <div>
          <section>
            <h2>What the work is like</h2>
            <p className="prose">{job.description}</p>
          </section>
          <section>
            <h2>{job.starter ? "How people usually get in" : "How I got the job"}</h2>
            <ol className="steps">{job.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
          </section>
          <p className="byline">
            {job.starter
              ? "Starter entry written by Job Lists, not a first-hand account. Pay is a rough estimate."
              : `Added by ${job.contributor}`}
          </p>
        </div>
      </div>
    </article>
  );
}
