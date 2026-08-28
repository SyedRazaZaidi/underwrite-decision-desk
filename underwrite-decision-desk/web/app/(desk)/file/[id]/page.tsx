"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, money, type Applicant } from "@/lib/api";

export default function FilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [row, setRow] = useState<Applicant | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    api<Applicant>(`/cases/${params.id}`)
      .then(setRow)
      .catch((e) => setError(e.message));
  }, [params.id]);

  async function stamp(action: "approved" | "declined" | "escalated") {
    if (!row) return;
    setBusy(action);
    try {
      const next = await api<Applicant>(`/cases/${row.id}/decide`, {
        method: "POST",
        body: JSON.stringify({ action, note }),
      });
      setRow(next);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy("");
    }
  }

  if (!row) {
    return <p className="p-10 text-folder">{error || "Pulling the file…"}</p>;
  }

  const maxAbs = Math.max(...row.reasons.map((r) => Math.abs(r.contribution)), 0.01);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <article className="border border-line bg-manila p-8 shadow-[8px_10px_0_#0b1f3a]">
        <p className="text-xs tracking-[0.2em] text-mute">FILE {row.id.toUpperCase()}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-serif text-5xl leading-none">{row.name}</h1>
          <div className="text-right">
            <p className="text-xs text-mute">Score (higher = safer)</p>
            <p className="font-serif text-6xl text-navy">{row.score}</p>
            <p className="text-sm text-mute">Chance of default {(row.pd * 100).toFixed(1)}%</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-mute">
          {row.city}, {row.region} · age {row.age_band} · {row.product}
        </p>
        <p className="mt-4 max-w-2xl text-base leading-relaxed">{row.story}</p>

        <dl className="mt-8 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <div className="bg-folder p-3">
            <dt className="text-xs text-mute">Income</dt>
            <dd className="font-serif text-xl">{money(row.annual_income)}</dd>
          </div>
          <div className="bg-folder p-3">
            <dt className="text-xs text-mute">Ask</dt>
            <dd className="font-serif text-xl">{money(row.requested_amount)}</dd>
          </div>
          <div className="bg-folder p-3">
            <dt className="text-xs text-mute">DTI</dt>
            <dd className="font-serif text-xl">{(row.dti * 100).toFixed(0)}%</dd>
          </div>
          <div className="bg-folder p-3">
            <dt className="text-xs text-mute">Utilisation</dt>
            <dd className="font-serif text-xl">{(row.credit_util * 100).toFixed(0)}%</dd>
          </div>
        </dl>

        <h2 className="mt-10 font-serif text-2xl">Why the model leaned this way</h2>
        <p className="mt-1 text-sm text-mute">Red raises default risk. Green supports approval. These are coefficients × your file — not magic.</p>
        <ul className="mt-4 space-y-2">
          {row.reasons.slice(0, 6).map((r) => (
            <li key={r.feature} className="text-sm">
              <div className="flex justify-between">
                <span>
                  {r.label} <span className="text-mute">({r.value})</span>
                </span>
                <span className={r.side === "raises risk" ? "text-stamp" : "text-pass"}>{r.side}</span>
              </div>
              <div className="mt-1 h-1.5 bg-folder">
                <div
                  className={r.contribution > 0 ? "h-full bg-stamp" : "h-full bg-pass"}
                  style={{ width: `${(Math.abs(r.contribution) / maxAbs) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </article>

      <aside className="border border-white/10 bg-navy p-6 text-manila">
        <p className="text-xs tracking-[0.2em] text-folder">YOUR STAMP</p>
        <p className="mt-2 font-serif text-2xl">
          Model suggests: <span className="capitalize">{row.recommendation}</span>
        </p>
        <p className="mt-3 text-sm text-manila/75">
          Policy: auto-lean approve if PD &lt; 18%, decline if PD &gt; 38%. You can override.
        </p>
        <label className="mt-6 block text-xs text-folder">
          Note on the file
          <textarea
            className="mt-2 h-24 w-full border border-white/20 bg-navy px-3 py-2 text-sm text-manila outline-none"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Why this stamp…"
          />
        </label>
        {error ? <p className="mt-3 text-sm text-folder">{error}</p> : null}
        <div className="mt-6 grid gap-2">
          <button
            disabled={!!busy || row.status !== "pending"}
            className="bg-pass py-3 text-sm text-white disabled:opacity-40"
            onClick={() => stamp("approved")}
          >
            {busy === "approved" ? "Stamping…" : "Approve"}
          </button>
          <button
            disabled={!!busy || row.status !== "pending"}
            className="bg-stamp py-3 text-sm text-white disabled:opacity-40"
            onClick={() => stamp("declined")}
          >
            {busy === "declined" ? "Stamping…" : "Decline"}
          </button>
          <button
            disabled={!!busy || row.status !== "pending"}
            className="border border-manila/40 py-3 text-sm disabled:opacity-40"
            onClick={() => stamp("escalated")}
          >
            {busy === "escalated" ? "Sending…" : "Escalate to lead"}
          </button>
        </div>
        {row.status !== "pending" ? (
          <p className="mt-4 text-sm">
            Already {row.status} by {row.decided_by}.
          </p>
        ) : null}
      </aside>
    </div>
  );
}
