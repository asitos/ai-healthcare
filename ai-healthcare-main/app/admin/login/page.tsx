"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { BackgroundDna } from "@/components/BackgroundDna";
import { InteractiveDotBackground } from "@/components/InteractiveDotBackground";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  DEMO_ORG_ACCOUNTS,
  type AdminOrgAccount,
  type AdminOrgSession,
} from "@/lib/admin-orgs";
import { readJson } from "@/lib/json";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  LoaderCircle,
  LogOut,
  X,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeOrg, setActiveOrg] = useState<AdminOrgSession | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/login", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; org?: AdminOrgSession | null } | null) => {
        if (data?.authenticated && data.org) {
          setActiveOrg(data.org);
        }
      })
      .catch(() => {});
  }, []);

  async function submitCredentials(loginEmail: string, loginPassword: string) {
    setBusy(true);
    setError("");
    try {
      const result = await readJson<{ authenticated: boolean; org: AdminOrgSession }>(
        await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: loginEmail, password: loginPassword }),
        }),
        "Could not verify organization credentials.",
      );
      setActiveOrg(result.org);
      router.push("/admin");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Invalid organization email or password.",
      );
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submitCredentials(email, password);
  }

  function fillPreset(account: AdminOrgAccount) {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
    setDemoOpen(false);
  }

  async function signOut() {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => {});
    setActiveOrg(null);
  }

  return (
    <main className="relative min-h-screen overflow-x-clip bg-canvas text-ink">
      <InteractiveDotBackground />
      <BackgroundDna />
      <header className="relative z-10 mx-auto flex h-[76px] max-w-[1240px] items-center justify-between border-b border-hairline px-5 md:px-8">
        <Link href="/" className="flex items-center gap-3 no-underline" aria-label="MediBot home">
          <Image
            src="/medibot-icon.png"
            alt=""
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0 object-contain"
          />
          <span>
            <span className="block font-display text-[19px] font-light tracking-tight text-ink">
              MediBot
            </span>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-ash">
              For care teams
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-4 py-2 text-[12px] font-semibold text-stone no-underline transition hover:border-stone"
          >
            <ArrowLeft size={14} /> Home
          </Link>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-76px)] max-w-[460px] flex-col justify-center px-5 pb-20 pt-8 md:pb-16">
        {activeOrg && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 p-4 shadow-card backdrop-blur-[2px]">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest">
                <CheckCircle2 size={17} />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-ink">
                  {activeOrg.hospitalName} ({activeOrg.city})
                </p>
                <p className="text-[10px] text-muted">
                  {activeOrg.email}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-[11px] font-semibold text-white no-underline hover:bg-[#185c47]"
              >
                Dashboard <ArrowRight size={12} />
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3 py-1.5 text-[11px] font-semibold text-stone hover:border-error hover:text-error"
              >
                <LogOut size={12} /> Sign out
              </button>
            </div>
          </div>
        )}

        <section className="rounded-2xl border border-line bg-white/95 p-6 shadow-card backdrop-blur-[2px] sm:p-8">
          <p className="text-eyebrow uppercase text-forest">
            Hospital & partner portal
          </p>
          <h1 className="mt-2 font-display text-[32px] font-light leading-[1.12] text-ink">
            Organization sign in
          </h1>
          <p className="mt-2 text-[12px] leading-relaxed text-stone">
            Sign in with your hospital desk account to manage treatment pricing,
            callback enquiries, and verified partner listings.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-[11px] text-red-700"
            >
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-[11px] font-semibold text-stone">
              Organization email
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="hamidia.admin@aarogyapath.demo"
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink outline-none focus:border-forest"
              />
            </label>

            <label className="block text-[11px] font-semibold text-stone">
              Password
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink outline-none focus:border-forest"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-[12px] font-semibold text-white transition hover:bg-[#185c47] disabled:opacity-50"
            >
              {busy ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" /> Signing in…
                </>
              ) : (
                <>
                  Sign in to dashboard <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound size={13} /> Have an admin key?
            </span>
            <Link
              href="/admin"
              className="font-semibold text-forest no-underline hover:underline"
            >
              Open admin key view →
            </Link>
          </div>
        </section>
      </div>

      <div className="fixed bottom-4 left-4 z-40 sm:bottom-5 sm:left-5">
        {demoOpen && (
          <section
            aria-label="Demo hospital logins"
            className="mb-3 max-h-[min(420px,calc(100dvh-110px))] w-[min(360px,calc(100vw-32px))] overflow-y-auto rounded-2xl border border-line bg-white p-4 shadow-card"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mint text-forest">
                  <Building2 size={15} />
                </span>
                <div>
                  <h2 className="text-[12px] font-semibold text-ink">
                    Demo hospital logins
                  </h2>
                  <p className="text-[9px] text-muted">
                    Select a preset account to fill or sign in
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                aria-label="Close demo logins"
                className="rounded-lg p-1 text-muted hover:bg-canvas hover:text-ink"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {DEMO_ORG_ACCOUNTS.map((account) => (
                <div
                  key={account.email}
                  className="rounded-xl border border-line bg-canvas p-3"
                >
                  <p className="text-[11px] font-semibold text-ink">
                    {account.hospitalName}
                  </p>
                  <p className="text-[9px] text-muted">
                    {account.city} · {account.role}
                  </p>
                  <div className="mt-1.5 space-y-0.5 font-mono text-[9px] text-stone">
                    <p>{account.email}</p>
                    <p>Pass: {account.password}</p>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fillPreset(account)}
                      className="rounded-full border border-line bg-white px-2.5 py-1 text-[9px] font-semibold text-stone transition hover:border-forest"
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setDemoOpen(false);
                        void submitCredentials(account.email, account.password);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-1 text-[9px] font-semibold text-white transition hover:bg-[#185c47] disabled:opacity-50"
                    >
                      Sign in <ArrowRight size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <button
          type="button"
          onClick={() => setDemoOpen((open) => !open)}
          aria-expanded={demoOpen}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink shadow-card transition hover:border-forest"
        >
          <Building2 size={14} className="text-forest" />
          <span>Demo hospital logins</span>
          {demoOpen ? (
            <ChevronDown size={14} className="text-stone" />
          ) : (
            <ChevronUp size={14} className="text-stone" />
          )}
        </button>
      </div>
    </main>
  );
}
