"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Activity,
  ArrowUpRight,
  Bell,
  Bot,
  Building2,
  ChevronDown,
  ClipboardList,
  Compass,
  HeartHandshake,
  HeartPulse,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MoreHorizontal,
  IndianRupee,
  PhoneCall,
  Siren,
  Stethoscope,
  WalletCards,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { PatientSession } from "@/lib/patient-accounts";

const patientGroups = [
  {
    label: "Start here",
    links: [{ href: "/patient", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Explore care",
    links: [
      { href: "/patient/assistant", label: "Care assistant", icon: Bot },
      { href: "/patient/discovery", label: "Find care", icon: Compass },
      { href: "/patient/partners", label: "Partner network", icon: HeartHandshake },
      { href: "/patient/estimator", label: "Cost estimator", icon: WalletCards },
    ],
  },
  {
    label: "Your next steps",
    links: [
      { href: "/patient/compare", label: "Compare hospitals", icon: Building2 },
      { href: "/patient/planner", label: "My care plan", icon: ClipboardList },
      { href: "/patient/reports", label: "Report reader", icon: Activity },
    ],
  },
  {
    label: "Urgent help",
    links: [{ href: "/patient/emergency", label: "Emergency finder", icon: Siren }],
  },
];

export function AppShell({
  children,
  title,
  subtitle,
  mode = "patient",
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  mode?: "patient" | "admin";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [patientSession, setPatientSession] = useState<PatientSession | null>(null);

  useEffect(() => {
    if (mode !== "patient") return;
    let active = true;
    fetch("/api/patient/login", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; patient?: PatientSession | null } | null) => {
        if (!active) return;
        setPatientSession(data?.authenticated && data.patient ? data.patient : null);
      })
      .catch(() => {});
    async function signOutPatient() {
    await fetch("/api/patient/login", { method: "DELETE" }).catch(() => {});
    setPatientSession(null);
    router.replace("/patient/login");
    router.refresh();
  }

  return () => {
      active = false;
    };
  }, [mode, pathname]);

  const patientInitials = patientSession
    ? patientSession.displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : "AP";
  const groups =
    mode === "admin"
      ? [
        {
          label: "Workspace",
          links: [
            { href: "/admin", label: "Overview", icon: LayoutDashboard },
            { href: "/admin/pricing", label: "Pricing & availability", icon: IndianRupee },
            { href: "/admin/enquiries", label: "Enquiries inbox", icon: Inbox },
            { href: "/admin/partners", label: "Partner network", icon: HeartHandshake },
          ],
        },
      ]
      : patientGroups;
  const isActive = (href: string) =>
    href === "/patient" || href === "/admin"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  const mobileLinks =
    mode === "admin"
      ? [
        { href: "/admin", label: "Home", icon: LayoutDashboard },
        { href: "/admin/pricing", label: "Pricing", icon: IndianRupee },
        { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
        { href: "/admin/partners", label: "Partners", icon: HeartHandshake },
      ]
      : [
        { href: "/patient", label: "Home", icon: LayoutDashboard },
        { href: "/patient/assistant", label: "Guide", icon: Bot },
        { href: "/patient/discovery", label: "Find care", icon: Compass },
        { href: "/patient/planner", label: "Plan", icon: ClipboardList },
      ];
  const moreIsActive =
    mode === "patient" &&
    ["/patient/estimator", "/patient/compare", "/patient/reports", "/patient/emergency"].some(
      isActive,
    );

  async function signOutPatient() {
    await fetch("/api/patient/login", { method: "DELETE" }).catch(() => {});
    setPatientSession(null);
    router.replace("/patient/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink lg:pb-0">
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col overflow-y-auto overscroll-contain border-r border-hairline bg-surface px-4 pb-24 pt-6 transition-transform lg:translate-x-0 lg:pb-6 ${menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          aria-label="MediBot home"
          className="flex shrink-0 items-center gap-3 px-3"
        >
          <Image
            src="/medibot-icon.png"
            alt=""
            width={40}
            height={40}
            priority
            className="h-10 w-10 shrink-0 object-contain"
          />
          <span>
            <span className="block font-display text-[19px] font-light tracking-tight text-ink">
              MediBot
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-ash">
              Care, with clarity
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="mt-8 flex flex-1 flex-col gap-6">
          {groups.map((group) => (
            <section key={group.label}>
              <h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ash">
                {group.label}
              </h2>
              <div className="flex flex-col gap-1">
                {group.links.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  const emergency = href === "/patient/emergency";
                  async function signOutPatient() {
    await fetch("/api/patient/login", { method: "DELETE" }).catch(() => {});
    setPatientSession(null);
    router.replace("/patient/login");
    router.refresh();
  }

  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[13px] font-medium transition ${emergency
                          ? active
                            ? "bg-error/10 text-error"
                            : "text-error hover:bg-error/10"
                          : active
                            ? "bg-sage-pale/55 text-forest"
                            : "text-stone hover:bg-canvas hover:text-ink"
                        }`}
                    >
                      <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                      {label}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="mt-6 shrink-0 rounded-lg border border-hairline bg-canvas p-4">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-forest">
            <Activity size={15} /> Decision support
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-stone">
            Compare local options and indicative costs before your next step.
          </p>
        </div>

        <Link
          href={mode === "admin" ? "/patient" : "/admin"}
          className="mt-4 flex shrink-0 items-center justify-between rounded-full border border-hairline px-4 py-2.5 text-[12px] font-semibold text-stone transition hover:border-stone hover:bg-canvas"
        >
          <span className="flex items-center gap-2">
            {mode === "admin" ? <HeartPulse size={15} /> : <Building2 size={15} />}
            {mode === "admin" ? "Patient view" : "Admin workspace"}
          </span>
          <ArrowUpRight size={14} className="text-ash" />
        </Link>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-hairline bg-canvas/95 px-5 backdrop-blur md:px-8">
          <button
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-full p-2 text-stone hover:bg-surface lg:hidden"
            aria-label="Toggle navigation"
          >
            <Menu size={20} />
          </button>
          <div className="hidden items-center gap-2 text-[12px] text-stone sm:flex">
            <MapPin size={15} className="text-olive" />
            <span>Care across Madhya Pradesh and India</span>
            <ChevronDown size={14} className="text-ash" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            {mode === "patient" && (
              <a
                href="tel:112"
                className="inline-flex items-center gap-1.5 rounded-full border border-error/25 bg-error/10 px-3 py-2 text-[11px] font-semibold text-error transition hover:bg-error/15"
                aria-label="Call emergency services at 112"
              >
                <PhoneCall size={13} />
                <span className="hidden sm:inline">Emergency</span>
                112
              </a>
            )}
            <ThemeToggle />
            <button
              aria-label="Notifications"
              className="relative rounded-full border border-hairline bg-surface p-2 text-stone hover:border-stone"
            >
              <Bell size={17} />
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-gold" />
            </button>
            <div className="flex items-center gap-2 border-l border-hairline pl-3">
              <Link
                href={mode === "admin" ? "/admin/login" : "/patient/login"}
                className="flex items-center gap-2 no-underline transition hover:opacity-80"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sage-pale text-[12px] font-bold text-forest">
                  {mode === "admin" ? "AP" : patientInitials}
                </div>
                <span className="hidden text-[12px] font-semibold text-ink sm:block">
                  {mode === "admin"
                    ? "Care partner"
                    : patientSession
                      ? patientSession.displayName
                      : "Guest patient"}
                </span>
                {mode === "patient" && (
                  <span className="text-[10px] font-semibold text-forest">
                    {patientSession ? "Switch" : "Sign in"}
                  </span>
                )}
              </Link>
              {mode === "patient" && patientSession && (
                <button
                  type="button"
                  onClick={() => void signOutPatient()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="rounded-full border border-hairline bg-surface p-1.5 text-stone transition hover:border-error hover:text-error"
                >
                  <LogOut size={13} />
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-10">
          <div className="mb-8">
            <div className="mb-2 flex items-center gap-2 text-eyebrow uppercase text-stone">
              {mode === "admin" ? <Stethoscope size={14} /> : <HeartPulse size={14} />}
              {mode === "admin" ? "Healthcare partner" : "Your care journey"}
            </div>
            <h1 className="font-display text-[30px] font-light leading-[1.15] tracking-tight text-ink md:text-[38px]">
              {title}
            </h1>
            <p className="mt-2 text-[14px] text-stone">{subtitle}</p>
          </div>
          {children}
        </main>
      </div>
      {menuOpen && (
        <button
          className="fixed inset-0 z-20 bg-ink/30 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      {!menuOpen && (
        <nav
          aria-label="Quick navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-hairline bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1.5 shadow-card backdrop-blur lg:hidden"
        >
          {mobileLinks.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            async function signOutPatient() {
    await fetch("/api/patient/login", { method: "DELETE" }).catch(() => {});
    setPatientSession(null);
    router.replace("/patient/login");
    router.refresh();
  }

  return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium ${active ? "text-forest" : "text-ash"
                  }`}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                <span>{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium ${moreIsActive ? "text-forest" : "text-ash"
              }`}
          >
            <MoreHorizontal size={18} />
            <span>More</span>
          </button>
        </nav>
      )}
    </div>
  );
}
