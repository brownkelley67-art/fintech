"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Check,
  Clock3,
  LockKeyhole,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

type AccountStatus = "ACTIVE" | "RESTRICTED" | "CLOSED";
type Account = {
  id: string;
  ownerId: string;
  name: string;
  currency: string;
  balance: string;
  status: AccountStatus;
  createdAt: string;
};
type Transaction = {
  id: string;
  accountId: string;
  description: string;
  category: string;
  amount: string;
  type: "CREDIT" | "DEBIT";
  status: string;
  createdAt: string;
  account: { name: string; ownerId: string; currency: string };
};
type AuditEntry = {
  id: string;
  actorId: string;
  action: string;
  entityId: string;
  details: string | null;
  createdAt: string;
};
type Overview = {
  accountCount: number;
  activeAccounts: number;
  restrictedAccounts: number;
  internalLedgerBalances: { currency: string; balance: string }[];
  transactionCount: number;
};

const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const sections = ["Overview", "Accounts", "Ledger", "Audit log"] as const;
type Section = (typeof sections)[number];

async function adminRequest<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof payload.error === "string" ? payload.error : "The request could not be completed.");
  }
  return payload as T;
}

function money(value: string, currency: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return `${value} ${currency}`;
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
}

function dateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function AdminDashboardPage() {
  const [token, setToken] = useState("");
  const [section, setSection] = useState<Section>("Overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [adjustAccount, setAdjustAccount] = useState<Account | null>(null);
  const [statusAccount, setStatusAccount] = useState<Account | null>(null);

  const filteredAccounts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term
      ? accounts.filter((account) => [account.name, account.ownerId, account.id].some((value) => value.toLowerCase().includes(term)))
      : accounts;
  }, [accounts, search]);

  async function loadDashboard(accessToken: string) {
    const [summary, customerAccounts, ledger, auditLog] = await Promise.all([
      adminRequest<Overview>(accessToken, "/api/admin/overview"),
      adminRequest<Account[]>(accessToken, "/api/admin/accounts"),
      adminRequest<Transaction[]>(accessToken, "/api/admin/transactions"),
      adminRequest<AuditEntry[]>(accessToken, "/api/admin/audit-log"),
    ]);
    setOverview(summary);
    setAccounts(customerAccounts);
    setTransactions(ledger);
    setAudit(auditLog);
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      if (!supabaseUrl || !supabaseKey) throw new Error("Supabase sign-in is not configured for this web app.");
      const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: supabaseKey },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.access_token !== "string") {
        throw new Error(result.msg ?? result.message ?? "Sign-in failed. Check your credentials.");
      }

      await loadDashboard(result.access_token);
      setToken(result.access_token);
      setMessage("Signed in securely. This session ends when you sign out or close this page.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function runAdminAction(action: () => Promise<unknown>, successMessage: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      await loadDashboard(token);
      setMessage(successMessage);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The action could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    setToken("");
    setOverview(null);
    setAccounts([]);
    setTransactions([]);
    setAudit([]);
    setMessage("");
    setError("");
  }

  if (!token) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f8fa] px-5 py-10 text-slate-900">
        <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="mb-7 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-emerald-800 text-white"><ShieldCheck size={21} /></span>
            <div><p className="text-lg font-semibold tracking-tight">Morrow <span className="font-normal text-slate-400">/ admin</span></p><p className="text-xs text-slate-500">Secure operations console</p></div>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin sign in</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Sign in with an administrator identity authorized by your Supabase project.</p>
          <form onSubmit={signIn} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">Email
              <input name="email" type="email" autoComplete="username" required className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <label className="block text-sm font-medium">Password
              <input name="password" type="password" autoComplete="current-password" required className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-emerald-900 py-3 text-sm font-semibold text-white transition hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Verifying access…" : "Sign in"}</button>
          </form>
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
            <p className="flex items-center gap-2 font-semibold"><LockKeyhole size={15} /> Internal ledger only</p>
            <p className="mt-1">This application is not connected to banks or payment networks and does not hold or move real funds.</p>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-400">Access is denied unless the signed-in Supabase user ID is on the server-side administrator allowlist.</p>
          <p className="mt-4 text-center text-xs text-slate-500">Customer? <Link href="/login" className="font-semibold text-emerald-800 hover:underline">Sign in</Link> · <Link href="/register" className="font-semibold text-emerald-800 hover:underline">Create a login</Link></p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1480px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white"><ShieldCheck size={19} /></span><span className="text-lg font-semibold tracking-tight">Morrow <span className="font-normal text-slate-400">/ operations</span></span></div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 sm:inline-flex">Internal ledger · no bank connection</span>
            <button onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"><LogOut size={15} /> Sign out</button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1480px] gap-7 px-5 py-7 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-9">
        <aside>
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Administration</p>
          <nav className="flex gap-2 overflow-x-auto lg:block lg:space-y-1" aria-label="Admin sections">
            {sections.map((item) => (
              <button key={item} onClick={() => setSection(item)} aria-current={section === item ? "page" : undefined} className={`shrink-0 rounded-xl px-3 py-2.5 text-sm font-medium transition lg:flex lg:w-full lg:items-center lg:gap-3 ${section === item ? "bg-emerald-50 text-emerald-900" : "text-slate-500 hover:bg-white hover:text-slate-900"}`}>
                {item === "Overview" && <Activity size={17} />}
                {item === "Accounts" && <Users size={17} />}
                {item === "Ledger" && <Banknote size={17} />}
                {item === "Audit log" && <Clock3 size={17} />}
                {item}
              </button>
            ))}
          </nav>
          <div className="mt-8 hidden rounded-2xl border border-slate-200 bg-white p-4 lg:block">
            <p className="text-xs font-semibold text-slate-800">Administrator controls</p>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">Customer accounts, account status, and internal ledger entries are managed here. Every change is audited.</p>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div><p className="mb-2 text-sm text-slate-500">Morrow operations</p><h1 className="text-2xl font-semibold tracking-tight sm:text-[30px]">{section}</h1><p className="mt-1.5 text-sm text-slate-500">Admin-managed accounts and internal ledger records.</p></div>
            {section === "Accounts" && <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950"><Plus size={16} /> Create customer account</button>}
          </div>

          {error && <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={16} /></button></div>}
          {message && <div role="status" className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check size={16} />{message}</div>}

          {section === "Overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Customer accounts" value={overview?.accountCount ?? 0} detail={`${overview?.activeAccounts ?? 0} active`} icon={Users} />
                <MetricCard label="Restricted accounts" value={overview?.restrictedAccounts ?? 0} detail="Admin review required" icon={LockKeyhole} />
                <MetricCard label="Ledger entries" value={overview?.transactionCount ?? 0} detail="Persisted entries" icon={Activity} />
                <MetricCard label="Currency balances" value={overview?.internalLedgerBalances.length ?? 0} detail="Internal records only" icon={Wallet} />
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="font-semibold">Internal ledger balances</h2><p className="mt-1 text-sm text-slate-500">Totals are grouped by currency and are not funds held at a bank.</p>
                  <div className="mt-4 divide-y divide-slate-100">{overview?.internalLedgerBalances.map((item) => <div key={item.currency} className="flex justify-between py-3 text-sm"><span>{item.currency}</span><strong>{money(item.balance, item.currency)}</strong></div>)}{overview?.internalLedgerBalances.length === 0 && <p className="py-6 text-sm text-slate-500">No accounts have been created.</p>}</div>
                </section>
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between"><div><h2 className="font-semibold">Recent ledger activity</h2><p className="mt-1 text-sm text-slate-500">Latest posted internal adjustments</p></div><button onClick={() => setSection("Ledger")} className="text-sm font-semibold text-emerald-800 hover:underline">View ledger</button></div>
                  <div className="mt-4 divide-y divide-slate-100">{transactions.slice(0, 5).map((entry) => <LedgerRow key={entry.id} entry={entry} />)}{transactions.length === 0 && <p className="py-6 text-sm text-slate-500">No ledger activity yet.</p>}</div>
                </section>
              </div>
            </div>
          )}

          {section === "Accounts" && (
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:px-6">
                <div><h2 className="font-semibold">Customer accounts</h2><p className="mt-1 text-sm text-slate-500">{accounts.length} persisted accounts</p></div>
                <label className="relative block w-full sm:w-64"><span className="sr-only">Search accounts</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search customer or ID" className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" /></label>
              </div>
              <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500"><tr><th className="px-6 py-3">Customer</th><th className="px-4 py-3">Account ID</th><th className="px-4 py-3">Internal balance</th><th className="px-4 py-3">Status</th><th className="px-6 py-3 text-right">Admin actions</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccounts.map((account) => <tr key={account.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5"><p className="font-semibold">{account.name}</p><p className="mt-0.5 text-xs text-slate-500">{account.ownerId}</p></td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500">{account.id}</td>
                    <td className="px-4 py-3.5 font-medium">{money(account.balance, account.currency)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={account.status} /></td>
                    <td className="px-6 py-3.5 text-right"><div className="flex justify-end gap-2"><button disabled={account.status !== "ACTIVE" || busy} onClick={() => setAdjustAccount(account)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-white disabled:opacity-40">Adjust ledger</button><button disabled={busy || account.status === "CLOSED"} onClick={() => setStatusAccount(account)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-white disabled:opacity-40">{account.status === "ACTIVE" ? "Manage status" : "Activate / close"}</button></div></td>
                  </tr>)}
                  {filteredAccounts.length === 0 && <tr><td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-500">{accounts.length === 0 ? "No customer accounts yet. Create an account to begin." : "No accounts match your search."}</td></tr>}
                </tbody>
              </table></div>
            </section>
          )}

          {section === "Ledger" && <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-4"><h2 className="font-semibold">Internal ledger</h2><p className="mt-1 text-sm text-slate-500">Admin-entered credits and debits only. No external deposits, withdrawals, or transfers.</p></div><div className="divide-y divide-slate-100">{transactions.map((entry) => <LedgerRow key={entry.id} entry={entry} />)}{transactions.length === 0 && <p className="py-8 text-sm text-slate-500">No ledger activity recorded.</p>}</div></section>}

          {section === "Audit log" && <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-4"><h2 className="font-semibold">Administrator activity</h2><p className="mt-1 text-sm text-slate-500">Persistent record of account and ledger changes.</p></div><div className="divide-y divide-slate-100">{audit.map((entry) => <div key={entry.id} className="flex items-start gap-3 py-4 first:pt-0"><span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500"><Clock3 size={15} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{entry.action.replaceAll("_", " ")}</p><p className="mt-1 break-all text-xs text-slate-500">{entry.entityId}{entry.details ? ` · ${entry.details}` : ""}</p><p className="mt-1 text-xs text-slate-400">Admin {entry.actorId} · {dateTime(entry.createdAt)}</p></div></div>)}{audit.length === 0 && <p className="py-8 text-sm text-slate-500">No admin activity recorded.</p>}</div></section>}

          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950"><strong>Internal ledger only.</strong> Entries represent application records, not deposits or funds held by a financial institution. Do not use for real-money banking or payments.</div>
        </section>
      </div>

      {showCreate && <CreateAccountModal busy={busy} onClose={() => setShowCreate(false)} onSubmit={(name, currency) => runAdminAction(async () => { await adminRequest(token, "/api/admin/accounts", { method: "POST", body: JSON.stringify({ name, currency }) }); setShowCreate(false); }, "Customer account created and audited.")} />}
      {adjustAccount && <LedgerAdjustmentModal account={adjustAccount} busy={busy} onClose={() => setAdjustAccount(null)} onSubmit={(type, amount, reason, idempotencyKey) => runAdminAction(async () => { await adminRequest(token, `/api/admin/accounts/${adjustAccount.id}/ledger-adjustments`, { method: "POST", body: JSON.stringify({ type, amount, reason, idempotencyKey }) }); setAdjustAccount(null); }, "Ledger adjustment posted and audited.")} />}
      {statusAccount && <AccountStatusModal account={statusAccount} busy={busy} onClose={() => setStatusAccount(null)} onSubmit={(status, reason) => runAdminAction(async () => { await adminRequest(token, `/api/admin/accounts/${statusAccount.id}/status`, { method: "PATCH", body: JSON.stringify({ status, reason }) }); setStatusAccount(null); }, "Account status changed and audited.")} />}
    </main>
  );
}

function MetricCard({ label, value, detail, icon: Icon }: { label: string; value: number; detail: string; icon: typeof Users }) {
  return <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><p className="text-sm text-slate-500">{label}</p><span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Icon size={17} /></span></div><p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></article>;
}

function StatusBadge({ status }: { status: AccountStatus }) {
  const style = status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : status === "RESTRICTED" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600";
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${style}`}>{status}</span>;
}

function LedgerRow({ entry }: { entry: Transaction }) {
  const isCredit = entry.type === "CREDIT";
  return <div className="flex items-center gap-3 py-3.5 first:pt-0"><span className={`grid size-9 shrink-0 place-items-center rounded-xl ${isCredit ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{isCredit ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{entry.account.name}</p><p className="mt-1 truncate text-xs text-slate-500">{entry.description} · {dateTime(entry.createdAt)}</p></div><p className={`whitespace-nowrap text-sm font-semibold ${isCredit ? "text-emerald-700" : "text-slate-800"}`}>{isCredit ? "+" : "−"}{money(entry.amount, entry.account.currency)}</p></div>;
}

function CreateAccountModal({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (name: string, currency: string) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit(String(form.get("name")), String(form.get("currency")));
  }
  return <Modal title="Create customer account" description="Create an empty internal ledger account. No bank account or funds are created." onClose={onClose}><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-medium">Customer name<input name="name" required minLength={2} maxLength={100} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-700" /></label><label className="block text-sm font-medium">Currency<select name="currency" defaultValue="USD" className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option>USD</option><option>EUR</option><option>GBP</option><option>CAD</option></select></label><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button disabled={busy} className="rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Create account</button></div></form></Modal>;
}

function LedgerAdjustmentModal({ account, busy, onClose, onSubmit }: { account: Account; busy: boolean; onClose: () => void; onSubmit: (type: "CREDIT" | "DEBIT", amount: string, reason: string, idempotencyKey: string) => void }) {
  const [idempotencyKey, setIdempotencyKey] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const key = idempotencyKey || window.crypto.randomUUID();
    setIdempotencyKey(key);
    onSubmit(String(form.get("type")) as "CREDIT" | "DEBIT", String(form.get("amount")), String(form.get("reason")), key);
  }
  return <Modal title="Post ledger adjustment" description={`${account.name} · current internal balance ${money(account.balance, account.currency)}`} onClose={onClose}><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-medium">Adjustment type<select name="type" className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="CREDIT">Credit</option><option value="DEBIT">Debit</option></select></label><label className="block text-sm font-medium">Amount<input name="amount" type="number" min="0.01" max="999999999.99" step="0.01" required className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label><label className="block text-sm font-medium">Reason<input name="reason" minLength={3} maxLength={240} required className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label><p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">This only changes an internal application record. It does not represent a real deposit, withdrawal, or payment.</p><div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button disabled={busy} className="rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Post adjustment</button></div></form></Modal>;
}

function AccountStatusModal({ account, busy, onClose, onSubmit }: { account: Account; busy: boolean; onClose: () => void; onSubmit: (status: AccountStatus, reason: string) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit(String(form.get("status")) as AccountStatus, String(form.get("reason")));
  }
  return <Modal title="Manage account status" description={`${account.name} · current status ${account.status}. Closed accounts cannot be reopened.`} onClose={onClose}><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-medium">New status<select name="status" defaultValue={account.status === "ACTIVE" ? "RESTRICTED" : account.status} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="ACTIVE">Active</option><option value="RESTRICTED">Restricted</option><option value="CLOSED" disabled={account.status === "CLOSED"}>Closed permanently</option></select></label><label className="block text-sm font-medium">Reason<input name="reason" required minLength={3} maxLength={240} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label><div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button disabled={busy} className="rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Save status</button></div></form></Modal>;
}

function Modal({ title, description, onClose, children }: { title: string; description: string; onClose: () => void; children: ReactNode }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="modal-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-start justify-between gap-4"><div><h2 id="modal-title" className="text-lg font-semibold">{title}</h2><p className="mt-1 text-sm leading-5 text-slate-500">{description}</p></div><button onClick={onClose} aria-label="Close dialog" className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>{children}</section></div>;
}
