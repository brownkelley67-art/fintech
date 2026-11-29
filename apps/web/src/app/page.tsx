import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  CircleDollarSign,
  LockKeyhole,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";

const capabilities = [
  {
    icon: UserRoundCheck,
    title: "Customer identities",
    description:
      "Give customers secure Supabase sign-in while keeping account provisioning under administrator control.",
  },
  {
    icon: CircleDollarSign,
    title: "Internal ledger",
    description:
      "Maintain application account balances and ledger entries in a persistent, auditable system.",
  },
  {
    icon: LockKeyhole,
    title: "Protected operations",
    description:
      "Restrict administrator actions to verified Supabase identities on the server-side allowlist.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create a login",
    description: "A customer registers and verifies a secure identity.",
  },
  {
    number: "02",
    title: "Provision an account",
    description: "An administrator creates and manages the internal ledger account.",
  },
  {
    number: "03",
    title: "Operate with visibility",
    description: "Ledger adjustments and account changes remain tied to an audit trail.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8f5] text-slate-950">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Link href="/" className="inline-flex items-center gap-3" aria-label="Morrow home">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-900 text-white shadow-sm">
            <ShieldCheck size={20} strokeWidth={1.8} />
          </span>
          <span>
            <span className="block text-[17px] font-bold leading-5 tracking-tight">Morrow</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Internal ledger
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Main navigation">
          <Link
            href="/admin"
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-900 sm:inline-flex"
          >
            Operations
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm transition hover:border-emerald-200 hover:text-emerald-900"
          >
            Sign in
            <ArrowRight size={15} />
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:px-10 lg:pb-20 lg:pt-20">
        <div className="max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-emerald-900">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            Administrator-managed platform
          </div>

          <h1 className="max-w-[780px] text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[72px]">
            Clarity for every
            <span className="block text-emerald-800">ledger decision.</span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
            Morrow brings customer identities, internal account records, and operational
            controls into one clear workspace.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-900 px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_30px_-14px_rgba(6,78,59,0.75)] transition hover:-translate-y-0.5 hover:bg-emerald-950"
            >
              Create a login
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 transition hover:border-emerald-300 hover:text-emerald-900"
            >
              Open operations console
            </Link>
          </div>

          <p className="mt-5 flex items-center gap-2 text-xs font-medium text-slate-500">
            <BadgeCheck size={14} className="text-emerald-700" />
            Internal application records — not real banking or payment services
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[520px] lg:mx-0 lg:ml-auto">
          <div className="absolute -inset-8 -z-10 rounded-full bg-emerald-100/60 blur-3xl" />
          <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_80px_-35px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  Operations overview
                </span>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">
                LIVE VIEW
              </span>
            </div>

            <div className="p-5 sm:p-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-emerald-950 p-5 text-white">
                  <p className="text-xs font-medium text-emerald-100/70">Account status</p>
                  <p className="mt-3 text-2xl font-semibold tracking-tight">Controlled</p>
                  <div className="mt-5 flex items-center gap-2 text-xs text-emerald-100/80">
                    <span className="size-2 rounded-full bg-emerald-400" />
                    Provisioned by admin
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-medium text-slate-500">Ledger activity</p>
                  <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Recorded</p>
                  <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-3/4 rounded-full bg-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <p className="text-xs font-bold text-slate-700">Recent controls</p>
                  <p className="text-[10px] font-semibold text-slate-400">AUDIT LOG</p>
                </div>
                {[
                  ["Account provisioned", "Administrator"],
                  ["Identity verified", "Supabase Auth"],
                  ["Ledger entry posted", "Internal record"],
                ].map(([title, detail], index) => (
                  <div
                    key={title}
                    className={`flex items-center gap-3 px-4 py-3 ${
                      index < 2 ? "border-b border-slate-100" : ""
                    }`}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-800">
                      {index === 0 ? (
                        <UserRoundCheck size={15} />
                      ) : index === 1 ? (
                        <ShieldCheck size={15} />
                      ) : (
                        <BookOpenCheck size={15} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800">{title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{detail}</p>
                    </div>
                    <span className="ml-auto size-1.5 shrink-0 rounded-full bg-emerald-500" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
              One controlled workspace
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-slate-950 sm:text-4xl">
              From login to ledger, with clear ownership.
            </h2>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-3xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_18px_40px_-28px_rgba(15,23,42,0.4)]"
              >
                <span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
                  <Icon size={21} strokeWidth={1.8} />
                </span>
                <h3 className="mt-6 text-lg font-bold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
              How it works
            </p>
            <h2 className="mt-4 max-w-md text-3xl font-semibold tracking-[-0.035em] text-slate-950 sm:text-4xl">
              A deliberate path from identity to record.
            </h2>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {steps.map((step) => (
              <article key={step.number} className="grid gap-3 py-6 sm:grid-cols-[52px_180px_1fr] sm:items-start">
                <span className="text-xs font-bold text-emerald-700">{step.number}</span>
                <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                <p className="text-sm leading-6 text-slate-500">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 rounded-[28px] bg-emerald-950 px-6 py-8 text-white sm:px-9 sm:py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
              Ready to begin
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Create your secure Morrow login.
            </h2>
          </div>
          <Link
            href="/register"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-emerald-950 transition hover:bg-emerald-50"
          >
            Get started
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-slate-500 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
        <p>© Morrow</p>
        <div className="flex items-center gap-5">
          <Link href="/login" className="transition hover:text-emerald-800">
            Customer sign-in
          </Link>
          <Link href="/admin" className="transition hover:text-emerald-800">
            Operations console
          </Link>
        </div>
      </footer>
    </main>
  );
}
