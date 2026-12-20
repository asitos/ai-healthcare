"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Bell,
  Bot,
  Building2,
  ChevronDown,
  ClipboardList,
  Compass,
  HeartPulse,
  LayoutDashboard,
  MapPin,
  Menu,
  MoreHorizontal,
  IndianRupee,
  PhoneCall,
  Siren,
  Stethoscope,
  WalletCards,
} from "lucide-react";
import { useState } from "react";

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
  const [menuOpen, setMenuOpen] = useState(false);
  const groups =
    mode === "admin"
      ? [
          {
            label: "Workspace",
            links: [
          { href: "/admin", label: "Overview", icon: LayoutDashboard },
          { href: "/admin/pricing", label: "Pricing & availability", icon: IndianRupee },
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

  return (
    <div className="min-h-screen bg-canvas pb-20 lg:pb-0">
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col border-r border-line bg-white px-4 py-6 transition-transform lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link href="/patient" className="flex items-center gap-3 px-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-white">
            <HeartPulse size={22} />
          </span>
          <span>
            <span className="block text-[17px] font-bold tracking-tight text-ink">
              AarogyaPath
            </span>
            <span className="block text-[11px] font-medium text-muted">
              CARE, WITH CLARITY
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="mt-8 flex flex-1 flex-col gap-6">
          {groups.map((group) => (
            <section key={group.label}>
              <h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#98a49f]">
                {group.label}
              </h2>
              <div className="flex flex-col gap-1">
                {group.links.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  const emergency = href === "/patient/emergency";
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${
                        emergency
                          ? active
                            ? "bg-[#321f1e] text-[#f08e81]"
                            : "text-[#f08e81] hover:bg-[#321f1e]"
                          : active
                            ? "bg-mint text-forest"
                            : "text-[#64746e] hover:bg-[#f4f7f5] hover:text-ink"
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

        <div className="rounded-2xl border border-line bg-[#f2f7f4] p-4">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-forest">
            <Activity size={15} /> Decision support
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Compare local options and indicative costs before your next step.
          </p>
        </div>

        <Link
          href={mode === "admin" ? "/patient" : "/admin"}
          className="mt-4 flex items-center justify-between rounded-xl border border-line px-3 py-3 text-[12px] font-semibold text-ink hover:bg-canvas"
        >
          <span className="flex items-center gap-2">
            {mode === "admin" ? <HeartPulse size={16} /> : <Building2 size={16} />}
            {mode === "admin" ? "Patient view" : "Admin workspace"}
          </span>
          <ArrowUpRight size={15} className="text-muted" />
        </Link>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-line bg-white/95 px-5 backdrop-blur md:px-8">
          <button
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg p-2 text-muted hover:bg-canvas lg:hidden"
            aria-label="Toggle navigation"
          >
            <Menu size={20} />
          </button>
          <div className="hidden items-center gap-2 text-[12px] text-muted sm:flex">
            <MapPin size={15} className="text-forest" />
            <span>Care across Madhya Pradesh and India</span>
            <ChevronDown size={14} />
          </div>
          <div className="ml-auto flex items-center gap-3">
            {mode === "patient" && (
              <a
                href="tel:112"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#70413c] bg-[#321f1e] px-2.5 py-2 text-[10px] font-semibold text-[#f08e81] transition hover:bg-[#452522] sm:px-3"
                aria-label="Call emergency services at 112"
              >
                <PhoneCall size={14} />
                <span className="hidden sm:inline">Emergency</span>
                112
              </a>
            )}
            <button
              aria-label="Notifications"
              className="relative rounded-full p-2 text-muted hover:bg-canvas"
            >
              <Bell size={18} />
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-forest" />
            </button>
            <div className="flex items-center gap-2 border-l border-line pl-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e4eee8] text-[12px] font-bold text-forest">
                AP
              </div>
              <span className="hidden text-[12px] font-semibold text-ink sm:block">
                {mode === "admin" ? "Care partner" : "Guest patient"}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-5 py-6 md:px-8 md:py-9">
          <div className="mb-7">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-forest">
              {mode === "admin" ? <Stethoscope size={14} /> : <HeartPulse size={14} />}
              {mode === "admin" ? "Healthcare partner" : "Your care journey"}
            </div>
            <h1 className="text-[26px] font-semibold tracking-tight text-ink md:text-[30px]">
              {title}
            </h1>
            <p className="mt-1.5 text-[13px] text-muted">{subtitle}</p>
          </div>
          {children}
        </main>
      </div>
      {menuOpen && (
        <button
          className="fixed inset-0 z-20 bg-ink/20 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      {!menuOpen && (
        <nav
          aria-label="Quick navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-[#10181b]/[0.98] px-1 pb-[env(safe-area-inset-bottom)] pt-1.5 shadow-[0_-8px_24px_rgba(0,0,0,0.2)] backdrop-blur lg:hidden"
        >
          {mobileLinks.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[9px] font-medium ${
                  active ? "text-[#8de0c2]" : "text-[#91a1a4]"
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
            className={`flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[9px] font-medium ${
              moreIsActive ? "text-[#8de0c2]" : "text-[#91a1a4]"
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
