"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type AuthPageProps = { mode: "login" | "register" };

export default function AuthPage({ mode }: AuthPageProps) {
  const isRegister = mode === "register";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const name = String(form.get("name") ?? "").trim();

    try {
      if (!supabaseUrl || !supabaseKey) {
        throw new Error("Authentication is not configured for this application.");
      }

      const endpoint = isRegister
        ? `${supabaseUrl.replace(/\/$/, "")}/auth/v1/signup`
        : `${supabaseUrl.replace(/\/$/, "")}/auth/v1/token?grant_type=password`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: supabaseKey },
        body: JSON.stringify(isRegister
          ? {
              email,
              password,
              data: { full_name: name },
            }
          : { email, password }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.msg ?? result.message ?? "The request could not be completed.");
      }

      if (isRegister) {
        if (typeof result.access_token === "string") {
          window.sessionStorage.setItem("morrow.customer.access-token", result.access_token);
          setNotice("Your sign-in is ready. A bank administrator must create your internal customer account before banking access is available.");
        } else {
          setNotice("Check your email to confirm your login. After verification, an administrator must create your internal customer account.");
        }
      } else {
        if (typeof result.access_token !== "string") {
          throw new Error("Sign-in succeeded without an active session. Check your email verification and try again.");
        }
        window.sessionStorage.setItem("morrow.customer.access-token", result.access_token);
        setNotice("You are signed in. Your banking account is managed and provisioned by an administrator.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8fa] px-5 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <Link href="/" className="mb-8 inline-flex items-center gap-3" aria-label="Morrow home">
          <span className="grid size-11 place-items-center rounded-2xl bg-emerald-800 text-white"><ShieldCheck size={21} /></span>
          <span><span className="block text-lg font-semibold tracking-tight">Morrow</span><span className="block text-xs text-slate-500">Banking services</span></span>
        </Link>

        <h1 className="text-2xl font-semibold tracking-tight">{isRegister ? "Create your login" : "Welcome back"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {isRegister
            ? "Register your secure sign-in. Customer ledger accounts are opened by an administrator."
            : "Sign in to your Morrow customer identity."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {isRegister && (
            <label className="block text-sm font-medium">Full name
              <input name="name" autoComplete="name" required minLength={2} maxLength={100} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
            </label>
          )}
          <label className="block text-sm font-medium">Email
            <input name="email" type="email" autoComplete="email" required className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label className="block text-sm font-medium">Password
            <input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 8 : undefined} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
            {isRegister && <span className="mt-1 block text-xs font-normal text-slate-400">Use at least 8 characters. Supabase enforces your configured password policy.</span>}
          </label>

          {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-3 text-sm leading-5 text-emerald-900">{notice}</p>}

          <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 py-3 text-sm font-semibold text-white transition hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? "Please wait…" : isRegister ? "Create login" : "Sign in"}
            {!busy && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          {isRegister ? "Already registered?" : "New to Morrow?"}{" "}
          <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-emerald-800 hover:underline">
            {isRegister ? "Sign in" : "Create a login"}
          </Link>
        </p>

        <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
          <p className="flex items-center gap-2 font-semibold"><LockKeyhole size={15} /> Administrator-managed accounts</p>
          <p className="mt-1">Creating a login does not open a deposit account or create real funds. An administrator provisions internal ledger accounts.</p>
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          Administrator? <Link href="/admin" className="font-medium text-slate-600 hover:underline">Open operations console</Link>
        </p>
      </section>
    </main>
  );
}
