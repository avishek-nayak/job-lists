import "server-only";
import { db } from "./db.ts";
import { ALL_INDIA, type Collar, type Status, type Workplace } from "./options.ts";

type Row = {
  id: number;
  user_id: number;
  contributor: string;
  title: string;
  summary: string;
  description: string;
  collar: Collar;
  type: string;
  workplace: Workplace;
  degree: number;
  certifications: string;
  pay_min: number;
  pay_max: number;
  locations: string;
  steps: string;
  starter: number;
  status: Status;
  admin_comment: string;
  version: number;
  updated_at: number;
};
export type Job = Omit<Row, "steps"> & { steps: string[] };

const SELECT = "SELECT j.*, u.name AS contributor FROM jobs j JOIN users u ON u.id = j.user_id";
// node:sqlite rows have a null prototype, which React will not pass to client components.
const toJob = (row: unknown): Job => {
  const r = row as Row;
  return { ...r, steps: JSON.parse(r.steps) };
};

export function getJob(id: string | number): Job | null {
  if (!/^\d{1,15}$/.test(String(id))) return null;
  const row = db().prepare(`${SELECT} WHERE j.id = ?`).get(Number(id));
  return row ? toJob(row) : null;
}

export function jobsByUser(userId: number) {
  return db().prepare(`${SELECT} WHERE j.user_id = ? ORDER BY j.updated_at DESC`).all(userId).map(toJob);
}

/** Pending is oldest first, so nobody waits at the back forever. */
export function jobsByStatus(status: Status) {
  const order = status === "pending" ? "ASC" : "DESC";
  return db().prepare(`${SELECT} WHERE j.status = ? ORDER BY j.updated_at ${order}`).all(status).map(toJob);
}

export function statusCounts(): Record<Status, number> {
  const counts = { pending: 0, approved: 0, rejected: 0 };
  for (const r of db().prepare("SELECT status, COUNT(*) AS n FROM jobs GROUP BY status").all())
    counts[r.status as Status] = Number(r.n);
  return counts;
}

export function approvedLocations(): string[] {
  const all = new Set<string>();
  for (const r of db().prepare("SELECT locations FROM jobs WHERE status = 'approved'").all())
    for (const place of String(r.locations).split(", ")) all.add(place);
  all.delete(ALL_INDIA);
  return [...all].sort((a, b) => a.localeCompare(b));
}

export const FILTER_KEYS = ["q", "work", "type", "collar", "degree", "cert", "pay", "place"] as const;
export type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

export const PAGE_SIZE = 48;

export function searchJobs(f: Filters, page: number) {
  const where = ["j.status = 'approved'"];
  const args: (string | number)[] = [];
  const add = (sql: string, ...values: (string | number)[]) => {
    where.push(sql);
    args.push(...values);
  };

  if (f.q) {
    const q = f.q.toLowerCase();
    add(
      `instr(lower(j.title || ' ' || j.summary || ' ' || j.description || ' ' || j.certifications
        || ' ' || j.type || ' ' || j.locations), ?) > 0`,
      q,
    );
  }
  if (f.type) add("j.type = ?", f.type);
  if (f.collar) add("j.collar = ?", f.collar);
  if (f.degree) add("j.degree = ?", f.degree === "yes" ? 1 : 0);
  if (f.cert) add(f.cert === "yes" ? "j.certifications <> ''" : "j.certifications = ''");
  if (f.pay && /^\d{1,9}$/.test(f.pay)) add("j.pay_max >= ?", Number(f.pay));
  if (f.place)
    add(
      `(instr(', ' || lower(j.locations) || ', ', ', ' || lower(?) || ', ') > 0
        OR instr(j.locations, '${ALL_INDIA}') > 0)`,
      f.place,
    );

  // Counts ignore the workplace filter, so each colour block shows what choosing it would give.
  const counts: Record<Workplace, number> = { field: 0, office: 0, hybrid: 0, remote: 0 };
  for (const r of db()
    .prepare(`SELECT j.workplace, COUNT(*) AS n FROM jobs j WHERE ${where.join(" AND ")} GROUP BY j.workplace`)
    .all(...args))
    counts[r.workplace as Workplace] = Number(r.n);
  const offField = counts.office + counts.hybrid + counts.remote;

  let total = counts.field + offField;
  if (f.work === "off") {
    where.push("j.workplace <> 'field'");
    total = offField;
  } else if (f.work) {
    add("j.workplace = ?", f.work);
    total = counts[f.work as Workplace] ?? 0;
  }

  const jobs = db()
    .prepare(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY j.updated_at DESC, j.id DESC LIMIT ? OFFSET ?`)
    .all(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE)
    .map(toJob);

  return { jobs, total, counts, offField };
}
