"use client";

import { useRef, useState } from "react";
import { saveJob } from "@/lib/actions";
import type { Job } from "@/lib/jobs";
import { COLLARS, TYPES, WORKPLACES } from "@/lib/options";
import { useFormAction } from "./useFormAction";

function Choice({ name, legend, options, value, onChange }: {
  name: string; legend: string; options: [string, string][]; value?: string; onChange?: (v: string) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      {options.map(([v, label]) => (
        <label key={v}>
          <input type="radio" name={name} value={v} defaultChecked={v === value} required onChange={() => onChange?.(v)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

const yesNo: [string, string][] = [["no", "Not needed"], ["yes", "Needed"]];

export function JobForm({ job }: { job?: Job }) {
  const { error, onSubmit, pending } = useFormAction(saveJob);
  const [cert, setCert] = useState(job ? (job.certifications ? "yes" : "no") : undefined);
  const nextKey = useRef(100);
  const [steps, setSteps] = useState(() => (job?.steps ?? ["", "", ""]).map((text, key) => ({ key, text })));

  return (
    <form className="form" method="post" onSubmit={onSubmit}>
      {job && <input type="hidden" name="id" value={job.id} />}

      <h2>The job</h2>
      <label>Job title<input name="title" defaultValue={job?.title} minLength={3} maxLength={80} required /></label>
      <label>
        In one line, what is it?
        <small>For example: Makes the footsteps and punches you hear in films.</small>
        <input name="summary" defaultValue={job?.summary} maxLength={160} required />
      </label>
      <label>
        What is the work like?
        <small>A normal day, the good parts and the hard parts.</small>
        <textarea name="description" rows={6} defaultValue={job?.description} minLength={30} maxLength={5000} required />
      </label>
      <Choice name="collar" legend="Collar" options={Object.entries(COLLARS)} value={job?.collar} />
      <label>
        Type of work
        <select name="type" defaultValue={job?.type ?? ""} required>
          <option value="" disabled>Choose one</option>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <Choice name="workplace" legend="Where does the work happen?" options={Object.entries(WORKPLACES)} value={job?.workplace} />

      <h2>Pay and place</h2>
      <div className="pair">
        <label>Lowest monthly pay (₹)<input name="pay_min" type="number" inputMode="numeric" min={1} step={1} defaultValue={job?.pay_min} required /></label>
        <label>Highest monthly pay (₹)<input name="pay_max" type="number" inputMode="numeric" min={1} step={1} defaultValue={job?.pay_max} required /></label>
      </div>
      <label>
        Cities or states where this job is common
        <small>Separate them with commas, or write All India.</small>
        <input name="locations" defaultValue={job?.locations} required />
      </label>

      <h2>What you need</h2>
      <Choice name="degree" legend="Degree" options={yesNo} value={job && (job.degree ? "yes" : "no")} />
      <Choice name="cert" legend="Certification or licence" options={yesNo} value={cert} onChange={setCert} />
      {cert === "yes" && (
        <label>Which ones?<input name="certifications" defaultValue={job?.certifications} maxLength={300} required /></label>
      )}

      <h2>How did you get the job?</h2>
      <p>Tell it in order, from first hearing about the job to day one.</p>
      <ol className="stepedit">
        {steps.map((step, i) => (
          <li key={step.key}>
            <textarea name="step" rows={2} defaultValue={step.text} aria-label={`Step ${i + 1}`} maxLength={1000} required={i === 0} />
            {steps.length > 1 && (
              <button type="button" className="linklike" aria-label={`Remove step ${i + 1}`}
                onClick={() => setSteps(steps.filter((s) => s.key !== step.key))}>Remove</button>
            )}
          </li>
        ))}
      </ol>
      {steps.length < 15 && (
        <button type="button" className="btn quiet" onClick={() => setSteps([...steps, { key: nextKey.current++, text: "" }])}>
          Add a step
        </button>
      )}

      <div className="submit">
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={pending}>{job ? "Submit again for review" : "Submit for review"}</button>
      </div>
    </form>
  );
}
