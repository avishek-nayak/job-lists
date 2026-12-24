import "server-only";
import { cache } from "react";
import { query, type Value } from "./db.ts";
import { ALL_INDIA, type Collar, type Status, type Workplace } from "./options.ts";

export type Job = {
  id: number;
  user_id: number;
  contributor: string;
  title: string;
  summary: string;
  description: string;
  collar: Collar;
  type: string;
  workplace: Workplace;
  degree: boolean;
  certifications: string;
  pay_min: number;
  pay_max: number;
  locations: string;
  steps: string[];
  starter: boolean;
  status: Status;
  admin_comment: string;
  version: number;
  updated_at: Date;
};

const SELECT = "SELECT j.*, u.name AS contributor FROM jobs j JOIN users u ON u.id = j.user_id";

export const isId = (id: string) => /^\d{1,9}$/.test(id);

export const getJob = cache(async (id: string): Promise<Job | null> => {
  if (!isId(id)) return null;
  return (await query<Job>(`${SELECT} WHERE j.id = $1`, [id])).rows[0] ?? null;
});

export async function jobsByUser(userId: number) {
  return (await query<Job>(`${SELECT} WHERE j.user_id = $1 ORDER BY j.updated_at DESC`, [userId])).rows;
}

/** Pending is oldest first, so nobody waits at the back forever. */
export async function jobsByStatus(status: Status) {
  const order = status === "pending" ? "ASC" : "DESC";
  return (await query<Job>(`${SELECT} WHERE j.status = $1 ORDER BY j.updated_at ${order}`, [status])).rows;
}

export async function statusCounts(): Promise<Record<Status, number>> {
  const counts = { pending: 0, approved: 0, rejected: 0 };
  const { rows } = await query<{ status: Status; n: number }>(
    "SELECT status, COUNT(*)::int AS n FROM jobs GROUP BY status",
  );
  for (const r of rows) counts[r.status] = r.n;
  return counts;
}

export async function approvedLocations(): Promise<string[]> {
  const { rows } = await query<{ place: string }>(
    "SELECT DISTINCT unnest(string_to_array(locations, ', ')) AS place FROM jobs WHERE status = 'approved'",
  );
  return rows
    .map((r) => r.place)
    .filter((place) => place !== ALL_INDIA)
    .sort((a, b) => a.localeCompare(b));
}

export const FILTER_KEYS = ["q", "work", "type", "collar", "degree", "cert", "pay", "place"] as const;
export type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

export const PAGE_SIZE = 48;

export async function searchJobs(f: Filters, page: number) {
  const where = ["j.status = 'approved'"];
  const args: Value[] = [];
  /** Adds a condition; `?` stands for the value. */
  const add = (sql: string, value: Value) => {
    args.push(value);
    where.push(sql.replace("?", `$${args.length}`));
  };

  if (f.q)
    add(
      `strpos(lower(concat_ws(' ', j.title, j.summary, j.description, j.certifications, j.type, j.locations)),
        lower(?::text)) > 0`,
      f.q,
    );
  if (f.type) add("j.type = ?", f.type);
  if (f.collar) add("j.collar = ?", f.collar);
  if (f.degree) add("j.degree = ?", f.degree === "yes");
  if (f.cert) add("(j.certifications <> '') = ?", f.cert === "yes");
  if (f.pay && /^\d{1,9}$/.test(f.pay)) add("j.pay_max >= ?", Number(f.pay));
  if (f.place)
    add(
      `(strpos(lower(', ' || j.locations || ', '), lower(', ' || ?::text || ', ')) > 0
        OR strpos(j.locations, '${ALL_INDIA}') > 0)`,
      f.place,
    );

  // Counts ignore the workplace filter, so each colour block shows what choosing it would give.
  const countQuery = query<{ workplace: Workplace; n: number }>(
    `SELECT j.workplace, COUNT(*)::int AS n FROM jobs j WHERE ${where.join(" AND ")} GROUP BY j.workplace`,
    [...args],
  );

  if (f.work === "off") where.push("j.workplace <> 'field'");
  else if (f.work) add("j.workplace = ?", f.work);
  const jobQuery = query<Job>(
    `${SELECT} WHERE ${where.join(" AND ")} ORDER BY j.updated_at DESC, j.id DESC
     LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    args,
  );

  const [{ rows: countRows }, { rows: jobs }] = await Promise.all([countQuery, jobQuery]);
  const counts: Record<Workplace, number> = { field: 0, office: 0, hybrid: 0, remote: 0 };
  for (const r of countRows) counts[r.workplace] = r.n;
  const offField = counts.office + counts.hybrid + counts.remote;
  const total = !f.work ? counts.field + offField : f.work === "off" ? offField : (counts[f.work as Workplace] ?? 0);

  return { jobs, total, counts, offField };
}
