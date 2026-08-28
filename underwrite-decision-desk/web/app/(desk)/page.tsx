"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, money, type Applicant } from "@/lib/api";

const REC: Record<string, string> = {
  approve: "Model: approve",
  review: "Model: review",
  decline: "Model: decline",
};

export default function InboxPage() {
  const [rows, setRows] = useState<Applicant[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Applicant[]>("/cases?status=pending")
      .then(setRows)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-xs tracking-[0.22em] text-folder">PENDING FILES</p>
      <h1 className="mt-2 font-serif text-4xl text-manila">Inbox</h1>
      <p className="mt-3 max-w-xl text-sm text-folder/80">
        Each card is a person asking for credit. The score is a guess. You still stamp the file.
      </p>
      {error ? <p className="mt-4 text-stamp">{error}</p> : null}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {rows.map((r) => (
          <Link
            key={r.id}
            href={`/file/${r.id}`}
            className="block border border-line bg-manila p-5 shadow-[4px_6px_0_#0b1f3a] transition hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-serif text-2xl">{r.name}</p>
                <p className="text-sm text-mute">
                  {r.city} · {r.product} · {money(r.requested_amount)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-serif text-3xl">{r.score}</p>
                <p className="text-[11px] text-mute">PD {(r.pd * 100).toFixed(1)}%</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-ink/80">{r.story}</p>
            <p className="mt-3 text-xs uppercase tracking-widest text-navy">{REC[r.recommendation]}</p>
          </Link>
        ))}
      </div>
      {rows.length === 0 && !error ? <p className="mt-10 text-folder">Inbox clear. Open the Book.</p> : null}
    </div>
  );
}
