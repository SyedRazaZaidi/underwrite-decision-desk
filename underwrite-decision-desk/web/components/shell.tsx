"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, clearSession, getToken, getUser, setSession, type Overview, type User } from "@/lib/api";

const NAV = [
  { href: "/", label: "Inbox" },
  { href: "/book", label: "Book" },
  { href: "/slices", label: "Fairness" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setUser(getUser());
    setReady(true);
    api<User>("/auth/me")
      .then((u) => {
        setSession(token, u);
        setUser(u);
      })
      .catch(() => undefined);
    api<Overview>("/overview")
      .then((o) => setPending(o.pending))
      .catch(() => undefined);
  }, [router, pathname]);

  if (!ready) {
    return <div className="grid h-full place-items-center bg-navy font-serif text-manila">Opening the book…</div>;
  }

  return (
    <div className="flex min-h-full flex-col bg-[#1a140c]">
      <header className="flex items-center justify-between border-b border-white/10 bg-navy px-6 py-3 text-manila">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-serif text-2xl tracking-tight">
            Underwrite
          </Link>
          <nav className="flex gap-1 text-sm">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 ${active ? "bg-manila text-navy" : "text-manila/70 hover:text-manila"}`}
                >
                  {item.label}
                  {item.href === "/" && pending > 0 ? <span className="ml-2 text-stamp">{pending}</span> : null}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-4 text-sm text-manila/80">
          <span>Underwriter {user?.name || "Syed Raza"}</span>
          <button
            onClick={() => {
              clearSession();
              router.replace("/login");
            }}
          >
            Sign out
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%228%22 height=%228%22><rect fill=%22%231a140c%22 width=%228%22 height=%228%22/><circle cx=%221%22 cy=%221%22 r=%220.6%22 fill=%22%23ead9b022%22/></svg>')]">
        {children}
      </div>
    </div>
  );
}
