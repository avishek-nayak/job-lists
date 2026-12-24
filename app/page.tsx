import Link from "next/link";
import { Filters } from "@/components/Filters";
import { approvedLocations, FILTER_KEYS, PAGE_SIZE, searchJobs, type Filters as Values } from "@/lib/jobs";
import { formatPay, WORKPLACES } from "@/lib/options";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Directory({ searchParams }: Props) {
  const params = await searchParams;
  const filters: Values = {};
  for (const key of FILTER_KEYS) {
    const value = params[key];
    if (typeof value === "string" && value) filters[key] = value.replaceAll("\0", "").slice(0, 100);
  }
  const page = Math.min(Math.max(1, Math.trunc(Number(params.page)) || 1), 10_000);
  const [{ jobs, total, counts, offField }, places] = await Promise.all([
    searchJobs(filters, page),
    approvedLocations(),
  ]);

  const href = (change: Values & { page?: string }) => {
    const query = new URLSearchParams(
      Object.entries({ ...filters, ...change }).filter(([, v]) => v) as [string, string][],
    );
    return query.size ? `/?${query}` : "/";
  };

  const blocks = [
    ["field", WORKPLACES.field, counts.field],
    ["off", "Off-field", offField],
    ["office", WORKPLACES.office, counts.office],
    ["hybrid", WORKPLACES.hybrid, counts.hybrid],
    ["remote", WORKPLACES.remote, counts.remote],
  ] as const;
  const filtered = Object.keys(filters).length > 0;

  return (
    <>
      <section className="intro">
        <h1>Work you don’t know exists</h1>
        <p>Real jobs across India, what they pay, and how people got them.</p>
      </section>

      <Filters values={filters} places={places} />

      <nav className="blocks" aria-label="Where the work happens">
        {blocks.map(([key, label, count]) => {
          const active = filters.work === key;
          return (
            <Link
              key={key} className={`block ${key}`} scroll={false} aria-current={active ? "true" : undefined}
              href={href({ work: active ? "" : key })}
            >
              <span>{label}</span> <strong>{count}</strong>
            </Link>
          );
        })}
      </nav>

      <div className="resultline">
        <h2 aria-live="polite">{total === 1 ? "1 job" : `${total} jobs`}</h2>
        {filtered && <Link href="/" scroll={false}>Clear filters</Link>}
      </div>

      {jobs.length ? (
        <ul className="tiles">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link className={`tile ${job.workplace}`} href={`/jobs/${job.id}`}>
                <h3>{job.title}</h3>
                <p>{job.summary}</p>
                <dl>
                  <div><dt>Monthly pay</dt><dd className="pay">{job.starter ? "About " : ""}{formatPay(job.pay_min, job.pay_max)}</dd></div>
                  <div><dt>Where</dt><dd>{WORKPLACES[job.workplace]}, {job.locations}</dd></div>
                  <div><dt>Entry</dt><dd>{job.degree ? "Degree needed" : "No degree needed"}</dd></div>
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <h3>{filtered ? "No jobs match these filters" : "No jobs here yet"}</h3>
          <p>{filtered ? "Clear a filter, or add the job if you know someone who does it." : "Be the first to add one."}</p>
          <Link className="btn" href="/dashboard/new">Add a job</Link>
        </div>
      )}

      {total > PAGE_SIZE && (
        <nav className="pager" aria-label="Pages">
          {page > 1 && <Link className="btn quiet" href={href({ page: String(page - 1) })}>Previous</Link>}
          {page * PAGE_SIZE < total && <Link className="btn quiet" href={href({ page: String(page + 1) })}>Next</Link>}
        </nav>
      )}
    </>
  );
}
