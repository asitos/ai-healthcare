"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { BackgroundDna } from "@/components/BackgroundDna";
import { InteractiveDotBackground } from "@/components/InteractiveDotBackground";
import { ThemeToggle } from "@/components/theme-toggle";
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
  UserRound,
  X,
} from "lucide-react";

export type PortalDemoPreset = {
  email: string;
  password: string;
  title: string;
  subtitle: string;
};

type ActiveSessionSummary = {
  title: string;
  subtitle: string;
};

type PortalLoginProps = {
  portalLabel: string;
  eyebrow: string;
  heading: string;
  subtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  submitLabel: string;
  apiPath: string;
  redirectHref: string;
  dashboardLabel: string;
  allowAdminKey?: boolean;
  altPrompt?: {
    label: string;
    href: string;
    linkText: string;
  };
  demoTitle: string;
  demoSubtitle: string;
  iconKind: "org" | "patient";
  presets: PortalDemoPreset[];
  extractSession: (payload: Record<string, unknown>) => ActiveSessionSummary | null;
};

function safeRedirectTarget(raw: string | null, fallback: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

export function PortalLogin({
  portalLabel,
  eyebrow,
  heading,
  subtitle,
  emailLabel,
  emailPlaceholder,
  submitLabel,
  apiPath,
  redirectHref,
  dashboardLabel,
  allowAdminKey = false,
  altPrompt,
  demoTitle,
  demoSubtitle,
  iconKind,
  presets,
  extractSession,
}: PortalLoginProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keyMode, setKeyMode] = useState(false);
  const [adminKeyInput, setAdminKeyInput] = useState("");
  const [activeSession, setActiveSession] = useState<ActiveSessionSummary | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const PortalIcon = iconKind === "org" ? Building2 : UserRound;

  useEffect(() => {
    fetch(apiPath, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Record<string, unknown> | null) => {
        if (!data || !data.authenticated) return;
        setActiveSession(extractSession(data));
      })
      .catch(() => {});
  }, [apiPath, extractSession]);

  function getPostLoginHref(): string {
    if (typeof window === "undefined") return redirectHref;
    const rawNext = new URLSearchParams(window.location.search).get("next");
    return safeRedirectTarget(rawNext, redirectHref);
  }

  async function submitPayload(payload: Record<string, string>) {
    setBusy(true);
    setError("");
    try {
      const result = await readJson<Record<string, unknown>>(
        await fetch(apiPath, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
        "Invalid credentials.",
      );
      setActiveSession(extractSession(result));
      router.push(getPostLoginHref());
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Invalid credentials.",
      );
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (keyMode) {
      void submitPayload({ adminKey: adminKeyInput });
    } else {
      void submitPayload({ email, password });
    }
  }

  function fillPreset(preset: PortalDemoPreset) {
    setKeyMode(false);
    setEmail(preset.email);
    setPassword(preset.password);
    setError("");
    setDemoOpen(false);
  }

  async function signOut() {
    await fetch(apiPath, { method: "DELETE" }).catch(() => {});
    setActiveSession(null);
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
              {portalLabel}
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
        {activeSession && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 p-4 shadow-card backdrop-blur-[2px]">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest">
                <CheckCircle2 size={17} />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-ink">
                  {activeSession.title}
                </p>
                <p className="text-[10px] text-muted">
                  {activeSession.subtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={redirectHref}
                className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-[11px] font-semibold text-white no-underline hover:bg-[#185c47]"
              >
                {dashboardLabel} <ArrowRight size={12} />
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
          <p className="text-eyebrow uppercase text-forest">{eyebrow}</p>
          <h1 className="mt-2 font-display text-[32px] font-light leading-[1.12] text-ink">
            {heading}
          </h1>
          <p className="mt-2 text-[12px] leading-relaxed text-stone">
            {subtitle}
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
            {keyMode ? (
              <label className="block text-[11px] font-semibold text-stone">
                Administrator access key
                <input
                  type="password"
                  required
                  value={adminKeyInput}
                  onChange={(event) => setAdminKeyInput(event.target.value)}
                  placeholder="Enter configured ADMIN_KEY"
                  className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink outline-none focus:border-forest"
                />
              </label>
            ) : (
              <>
                <label className="block text-[11px] font-semibold text-stone">
                  {emailLabel}
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={emailPlaceholder}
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
              </>
            )}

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
                  {keyMode ? "Verify key & open dashboard" : submitLabel} <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {allowAdminKey ? (
            <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <KeyRound size={13} />
                {keyMode ? "Using system key" : "Have an admin key?"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setKeyMode((current) => !current);
                  setError("");
                }}
                className="font-semibold text-forest hover:underline"
              >
                {keyMode ? "Use organization login" : "Sign in with key"}
              </button>
            </div>
          ) : (
            altPrompt && (
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound size={13} /> {altPrompt.label}
                </span>
                <Link
                  href={altPrompt.href}
                  className="font-semibold text-forest no-underline hover:underline"
                >
                  {altPrompt.linkText}
                </Link>
              </div>
            )
          )}
        </section>
      </div>

      <div className="fixed bottom-4 left-4 z-40 sm:bottom-5 sm:left-5">
        {demoOpen && (
          <section
            aria-label={demoTitle}
            className="mb-3 max-h-[min(420px,calc(100dvh-110px))] w-[min(360px,calc(100vw-32px))] overflow-y-auto rounded-2xl border border-line bg-white p-4 shadow-card"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mint text-forest">
                  <PortalIcon size={15} />
                </span>
                <div>
                  <h2 className="text-[12px] font-semibold text-ink">{demoTitle}</h2>
                  <p className="text-[9px] text-muted">{demoSubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                aria-label={`Close ${demoTitle.toLowerCase()}`}
                className="rounded-lg p-1 text-muted hover:bg-canvas hover:text-ink"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {presets.map((preset) => (
                <div
                  key={preset.email}
                  className="rounded-xl border border-line bg-canvas p-3"
                >
                  <p className="text-[11px] font-semibold text-ink">{preset.title}</p>
                  <p className="text-[9px] text-muted">{preset.subtitle}</p>
                  <div className="mt-1.5 space-y-0.5 font-mono text-[9px] text-stone">
                    <p>{preset.email}</p>
                    <p>Pass: {preset.password}</p>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fillPreset(preset)}
                      className="rounded-full border border-line bg-white px-2.5 py-1 text-[9px] font-semibold text-stone transition hover:border-forest"
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setDemoOpen(false);
                        void submitPayload({
                          email: preset.email,
                          password: preset.password,
                        });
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
          <PortalIcon size={14} className="text-forest" />
          <span>{demoTitle}</span>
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
