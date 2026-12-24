"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import type { Filters as Values } from "@/lib/jobs";
import { COLLARS, TYPES } from "@/lib/options";

export function Filters({ values, places }: { values: Values; places: string[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(values);

  function apply(change: Values) {
    const next = { ...shown, ...change };
    const query = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
    startTransition(() => {
      setShown(next);
      router.push(query.size ? `/?${query}` : "/", { scroll: false });
    });
  }

  const select = (key: keyof Values, label: string, options: [string, string][]) => (
    <label>
      {label}
      <select name={key} value={shown[key] ?? ""} onChange={(e) => apply({ [key]: e.target.value })}>
        <option value="">Any</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );

  return (
    <form
      className="filters"
      role="search"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        apply({ q: String(new FormData(e.currentTarget).get("q")).trim() });
      }}
    >
      <div className="searchbox">
        <input
          key={values.q ?? ""} type="search" name="q" defaultValue={values.q} aria-label="Search jobs"
          placeholder="Try “diver”, “tea” or “Surat”" maxLength={100}
        />
        <button className="btn">Search</button>
      </div>
      <div className="selects">
        {select("type", "Type of work", TYPES.map((t) => [t, t]))}
        {select("collar", "Collar", Object.entries(COLLARS))}
        {select("degree", "Degree", [["no", "Not needed"], ["yes", "Needed"]])}
        {select("cert", "Certification", [["no", "Not needed"], ["yes", "Needed"]])}
        {select("pay", "Can pay at least", [["20000", "₹20,000 a month"], ["50000", "₹50,000 a month"], ["100000", "₹1,00,000 a month"], ["200000", "₹2,00,000 a month"]])}
        {select("place", "City or state", places.map((p) => [p, p]))}
      </div>
    </form>
  );
}
