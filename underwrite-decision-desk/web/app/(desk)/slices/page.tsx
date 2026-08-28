"use client";

import { useEffect, useState } from "react";
import { api, type Overview, type SliceRow } from "@/lib/api";

export default function SlicesPage() {
  const [ov, setOv] = useState<Overview | null>(null);
  const [slices, setSlices] = useState<{ region: SliceRow[]; age_band: SliceRow[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api<Overview>("/overview"), api<{ region: SliceRow[]; age_band: SliceRow[] }>("/slices")])
      .then(([a, b]) => {
        setOv(a);
        setSlices(b);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-xs tracking-[0.22em] text-folder">MONITORING</p>
      <h1 className="mt-2 font-serif text-4xl text-manila">Fairness</h1>
      <p className="mt-3 max-w-2xl text-sm text-folder/80">
        Region and age band are <strong className="text-manila">not</strong> inputs to the score. We still watch
        approval rates by group. That is the BSAI part: measure harm even when you did not train on the attribute.
      </p>
      {error ? <p className="mt-4 text-stamp">{error}</p> : null}
      {ov ? (
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Pending", ov.pending],
            ["Approved", ov.approved],
            ["Declined", ov.declined],
            ["Escalated", ov.escalated],
          ].map(([k, v]) => (
            <div key={String(k)} className="bg-navy p-4 text-manila ring-1 ring-white/10">
              <p className="text-xs text-folder">{k}</p>
              <p className="font-serif text-3xl">{v}</p>
            </div>
          ))}
        </div>
      ) : null}

      {slices
        ? (
            [
              ["By region (not in the model)", slices.region],
              ["By age band (not in the model)", slices.age_band],
            ] as const
          ).map(([title, rows]) => (
            <section key={title} className="mt-10">
              <h2 className="font-serif text-2xl text-manila">{title}</h2>
              <table className="mt-4 w-full text-left text-sm text-manila">
                <thead className="text-folder">
                  <tr>
                    <th className="py-2">Group</th>
                    <th>n</th>
                    <th>Mean PD</th>
                    <th>Approval rate</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key} className="border-t border-white/10">
                      <td className="py-2">{r.key}</td>
                      <td>{r.n}</td>
                      <td>{(r.mean_pd * 100).toFixed(1)}%</td>
                      <td>
                        <span className="inline-block h-2 bg-folder align-middle" style={{ width: `${r.approval_rate * 120}px` }} />{" "}
                        {(r.approval_rate * 100).toFixed(0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))
        : null}
    </div>
  );
}
