"use client";

import { useEffect, useState } from "react";
import { api, money, when, type Applicant, type AuditEvent } from "@/lib/api";

const STAMP: Record<string, string> = {
  pending: "PENDING",
  approved: "APPROVED",
  declined: "DECLINED",
  escalated: "ESCALATED",
};

export default function BookPage() {
  const [rows, setRows] = useState<Applicant[]>([]);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api<Applicant[]>("/cases"), api<AuditEvent[]>("/audit")])
      .then(([a, b]) => {
        setRows(a);
        setAudit(b);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-xs tracking-[0.22em] text-folder">LEDGER</p>
      <h1 className="mt-2 font-serif text-4xl text-manila">Book</h1>
      <p className="mt-3 text-sm text-folder/80">Every stamp. This is what an auditor would read.</p>
      {error ? <p className="mt-4 text-stamp">{error}</p> : null}
      <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
        {rows.map((r) => (
          <li key={r.id} className="grid grid-cols-[8rem_1fr_auto] items-baseline gap-4 py-4 text-sm text-manila">
            <span className={r.status === "approved" ? "text-pass" : r.status === "declined" ? "text-stamp" : "text-folder"}>
              {STAMP[r.status]}
            </span>
            <div>
              <p className="font-serif text-xl">{r.name}</p>
              <p className="text-folder/70">
                {money(r.requested_amount)} · score {r.score}
                {r.decision_note ? ` · ${r.decision_note}` : ""}
              </p>
            </div>
            <span className="text-folder/60">{r.decided_by || "—"}</span>
          </li>
        ))}
      </ul>
      <h2 className="mt-12 font-serif text-2xl text-manila">Who did what</h2>
      <ul className="mt-4 space-y-0">
        {audit.map((r) => (
          <li key={r.id} className="grid grid-cols-[9rem_1fr] gap-4 border-t border-white/10 py-3 text-sm text-manila/85">
            <span className="text-folder/60">{when(r.created_at)}</span>
            <div>
              {r.actor} · {r.action}
              {r.detail ? <div className="text-folder/60">{r.detail}</div> : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
