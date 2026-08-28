"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("underwriter@underwrite.dev");
  const [password, setPassword] = useState("underwrite-demo");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-full lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden overflow-hidden bg-navy p-14 text-manila lg:block">
        <p className="text-xs tracking-[0.28em] text-folder">CREDIT COMMITTEE</p>
        <h1 className="mt-6 max-w-lg font-serif text-5xl leading-tight">The model scores. You stamp the file.</h1>
        <ol className="mt-10 max-w-md space-y-4 text-sm text-manila/80">
          <li>
            <span className="text-folder">1</span> Open a pending file. Read the person, not just the number.
          </li>
          <li>
            <span className="text-folder">2</span> Red bars raise risk. Green bars support approval. Region is{" "}
            <em>not</em> in the model.
          </li>
          <li>
            <span className="text-folder">3</span> Stamp Approve, Decline, or Escalate. That stamp is the product.
          </li>
        </ol>
      </section>
      <section className="flex items-center bg-manila px-8 py-16">
        <form className="mx-auto w-full max-w-sm" onSubmit={onSubmit}>
          <p className="font-serif text-3xl">Underwrite</p>
          <p className="mt-2 text-sm text-mute">Welcome, Syed Raza. Demo book — no bank data.</p>
          <label className="mt-8 block text-xs text-mute">
            Email
            <input
              className="mt-2 w-full border border-line bg-folder px-3 py-2.5 text-sm outline-none focus:border-navy"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="mt-4 block text-xs text-mute">
            Password
            <input
              type="password"
              className="mt-2 w-full border border-line bg-folder px-3 py-2.5 text-sm outline-none focus:border-navy"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error ? <p className="mt-3 text-sm text-stamp">{error}</p> : null}
          <button type="submit" disabled={busy} className="mt-6 w-full bg-navy py-3 text-sm text-manila">
            {busy ? "Opening…" : "Open the book"}
          </button>
          <p className="mt-4 text-[11px] text-mute">underwriter@underwrite.dev / underwrite-demo</p>
        </form>
      </section>
    </div>
  );
}
