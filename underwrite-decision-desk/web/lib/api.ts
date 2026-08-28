export type User = { id: string; email: string; name: string; role: string };

export type Reason = {
  feature: string;
  label: string;
  contribution: number;
  value: number;
  side: string;
};

export type Applicant = {
  id: string;
  name: string;
  city: string;
  region: string;
  age_band: string;
  product: string;
  annual_income: number;
  dti: number;
  credit_util: number;
  late_12m: number;
  inquiries_6m: number;
  employment_months: number;
  requested_amount: number;
  existing_balance: number;
  story: string;
  pd: number;
  score: number;
  recommendation: string;
  status: string;
  decision_note: string;
  decided_by: string;
  decided_at: string | null;
  created_at: string;
  reasons: Reason[];
};

export type Overview = {
  pending: number;
  approved: number;
  declined: number;
  escalated: number;
  mean_pd_pending: number;
  cutoff_approve: number;
  cutoff_decline: number;
};

export type SliceRow = {
  key: string;
  n: number;
  pending: number;
  approved: number;
  declined: number;
  mean_pd: number;
  approval_rate: number;
};

export type AuditEvent = {
  id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string;
  detail: string;
  created_at: string;
};

export const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("uw_token");
}

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("uw_user");
  return raw ? (JSON.parse(raw) as User) : null;
}

export function setSession(token: string, user: User) {
  localStorage.setItem("uw_token", token);
  localStorage.setItem("uw_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("uw_token");
  localStorage.removeItem("uw_user");
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API}${path}`, { ...init, headers });
  if (res.status === 401) {
    clearSession();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Not signed in");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { detail?: string }).detail || res.statusText);
  return data as T;
}

export async function login(email: string, password: string) {
  const data = await api<{ token: string; user: User }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setSession(data.token, data.user);
  return data.user;
}

export function money(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export function when(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso.endsWith("Z") ? iso : `${iso}Z`);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
