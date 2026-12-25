import Link from "next/link";
import {
  ArrowRight,
  Bot,
  ClipboardCheck,
  MapPin,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";

const shortcuts = [
  {
    href: "/patient/assistant",
    icon: Bot,
    title: "Talk to your care assistant",
    detail: "Share what’s on your mind in English or Hindi",
    color: "bg-sage-pale text-forest",
  },
  {
    href: "/patient/estimator",
    icon: WalletCards,
    title: "Understand treatment costs",
    detail: "Get a transparent, itemized price range",
    color: "bg-gold-pale/60 text-espresso",
  },
  {
    href: "/patient/discovery",
    icon: MapPin,
    title: "Find care near you",
    detail: "Explore hospitals and specialists",
    color: "bg-surface-grey text-stone",
  },
  {
    href: "/patient/planner",
    icon: ClipboardCheck,
    title: "Plan your next steps",
    detail: "Keep budgets and appointments together",
    color: "bg-clay/15 text-clay",
  },
];

export default function PatientHome() {
  return (
    <AppShell
      title="Good care starts with a clear next step."
      subtitle="A thoughtful place to explore care options, understand costs, and plan ahead."
    >
      <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="relative overflow-hidden rounded-lg bg-forest-band p-7 text-on-dark md:p-9">
          <div className="relative max-w-[540px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-on-dark/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em]">
              <ShieldCheck size={13} /> Here to help you navigate
            </span>
            <h2 className="mt-5 font-display text-[30px] font-light leading-[1.15] md:text-[38px]">
              Care that makes sense for you, and your budget.
            </h2>
            <p className="mt-3 max-w-[440px] text-[14px] leading-relaxed text-on-dark/80">
              Compare local facilities, explore indicative treatment costs, and
              make an informed plan at your own pace.
            </p>
            <Link
              href="/patient/estimator"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-5 py-3 text-[13px] font-semibold text-stone transition hover:bg-surface"
            >
              Explore care costs <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-6 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-semibold text-ink">A good place to start</p>
              <p className="mt-1 text-[12px] text-ash">Simple support, whenever you need it</p>
            </div>
            <span className="rounded-full bg-sage-pale/60 px-3 py-1 text-[11px] font-semibold text-forest">
              EN · हिं
            </span>
          </div>
          <div className="mt-5 rounded-lg bg-canvas p-4">
            <div className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-forest">
                <Bot size={17} />
              </span>
              <p className="text-[13px] leading-relaxed text-stone">
                “I can help you find the right kind of care and make sense of
                costs. I’m not a doctor, but I can help you prepare for a
                conversation with one.”
              </p>
            </div>
            <Link
              href="/patient/assistant"
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-stone hover:text-ink"
            >
              Start a conversation <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-display text-[24px] font-light text-ink">What would help today?</h2>
            <p className="mt-1 text-[13px] text-ash">Choose a place to begin. You’re in control.</p>
          </div>
          <Link href="/patient/discovery" className="hidden items-center gap-1 text-[12px] font-semibold text-stone hover:text-ink sm:flex">
            Explore all <ArrowRight size={13} />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map(({ href, icon: Icon, title, detail, color }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-lg border border-hairline bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-stone/40"
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-full ${color}`}>
                <Icon size={18} />
              </span>
              <h3 className="mt-4 text-[14px] font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 min-h-9 text-[12px] leading-relaxed text-stone">{detail}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-stone">
                Get started <ArrowRight size={12} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
