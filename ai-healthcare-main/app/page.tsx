import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BackgroundDna } from "@/components/BackgroundDna";
import { CarePathwaySection } from "@/components/CarePathwaySection";
import { InteractiveDotBackground } from "@/components/InteractiveDotBackground";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  Bot,
  Building2,
  Check,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
  WalletCards,
} from "lucide-react";

export const metadata: Metadata = {
  title: "MediBot | A clearer path to care",
  description:
    "Explore care options, understand indicative costs, and plan your next steps with MediBot.",
};

const tools = [
  {
    icon: Bot,
    number: "01",
    href: "/patient/assistant",
    title: "Start with a question",
    description:
      "Get general care-navigation guidance in English or Hindi, with clear reminders to consult a clinician.",
    label: "Bilingual assistant",
    badgeClass: "bg-sage-pale text-forest",
  },
  {
    icon: IndianRupee,
    number: "02",
    href: "/patient/estimator",
    title: "Understand the costs",
    description:
      "See an itemized indicative range shaped by city tier, facility category, and room type.",
    label: "Transparent estimates",
    badgeClass: "bg-gold-pale/60 text-espresso",
  },
  {
    icon: MapPin,
    number: "03",
    href: "/patient/discovery",
    title: "Explore nearby care",
    description:
      "Browse hospital and doctor listings across Indian cities, compare options, and view facilities on a map.",
    label: "Local discovery",
    badgeClass: "bg-surface-grey text-stone",
  },
  {
    icon: WalletCards,
    number: "04",
    href: "/patient/planner",
    title: "Plan the next step",
    description:
      "Keep a simple care budget, track planned expenses, and note upcoming appointments.",
    label: "Personal planning",
    badgeClass: "bg-clay/15 text-clay",
  },
];

export default function Home() {
  return (
    <main
      id="landing-page-root"
      className="relative min-h-screen overflow-x-clip bg-canvas text-ink"
    >
      <InteractiveDotBackground />
      <BackgroundDna />
      <header className="relative z-10 mx-auto flex h-[76px] max-w-[1240px] items-center justify-between border-b border-hairline px-5 md:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="MediBot home">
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
              Care, with clarity
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-3 text-ui font-medium sm:gap-6">
          <a href="#how-it-works" className="hidden text-stone transition hover:text-ink sm:block">
            How it works
          </a>
          <Link
            href="/kiosk"
            className="hidden text-stone transition hover:text-ink sm:block"
          >
            Kiosk
          </Link>
          <Link
            href="/patient/login"
            className="hidden text-stone transition hover:text-ink sm:block"
          >
            Patient login
          </Link>
          <Link
            href="/admin/login"
            className="hidden text-stone transition hover:text-ink sm:block"
          >
            For care teams
          </Link>
          <ThemeToggle />
          <Link
            href="/patient"
            className="inline-flex items-center gap-2 rounded-full border border-stone bg-canvas px-4 py-2 text-ui font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
          >
            Open the app <ArrowRight size={14} />
          </Link>
        </nav>
      </header>

      <section className="relative z-10 mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-20 pt-16 md:grid-cols-[1.08fr_0.92fr] md:px-8 md:pb-28 md:pt-24">
        <div>
          <p className="mb-5 text-eyebrow uppercase text-stone">
            Healthcare navigator · India
          </p>
          <h1 className="max-w-[660px] font-display text-[44px] font-light leading-[1.08] tracking-tight text-ink sm:text-[56px] lg:text-[68px]">
            Make your next
            <br />
            healthcare step
            <br />
            <span className="italic text-forest">with clarity.</span>
          </h1>
          <p className="mt-6 max-w-[520px] text-body-sm leading-relaxed text-stone sm:text-body">
            Explore care options, understand indicative costs, and organize your
            next steps in one place.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/patient"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-button text-on-primary transition hover:opacity-90"
            >
              Explore patient tools <ArrowRight size={16} />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-stone bg-canvas px-6 py-3.5 text-button text-stone transition hover:bg-stone hover:text-on-stone"
            >
              See how it works <ArrowDown size={15} />
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-caption text-ash">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-olive" /> No diagnosis
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AudioLines size={14} className="text-gold" /> English + हिन्दी
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={14} className="text-clay" /> Synthetic cost data
            </span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[510px] md:ml-auto">
          <div className="rounded-lg border border-hairline bg-surface/95 p-5 shadow-card backdrop-blur-[2px] sm:p-6">
            <div className="border-b border-hairline pb-4">
              <div className="flex items-center gap-3">
                <Image
                  src="/medibot-icon.png"
                  alt=""
                  width={36}
                  height={36}
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <div>
                  <p className="text-ui font-semibold text-ink">Your care workspace</p>
                  <p className="text-caption text-ash">Direct links to patient tools</p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 py-4 sm:grid-cols-2">
              <Link
                href="/patient/assistant"
                className="group block rounded-lg border border-hairline bg-canvas p-4 no-underline transition hover:border-forest/50 hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sage-pale text-forest">
                    <Bot size={16} />
                  </span>
                  <span className="text-[11px] font-medium text-ash">EN · हिं</span>
                </div>
                <p className="mt-4 text-ui font-semibold text-ink">Care guidance</p>
                <p className="mt-1 text-caption leading-relaxed text-stone">
                  Find a practical next step, not a diagnosis.
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-caption font-semibold text-forest">
                  Ask a question{" "}
                  <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
              <Link
                href="/patient/estimator"
                className="group block rounded-lg border border-hairline bg-canvas p-4 no-underline transition hover:border-gold/60 hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-pale/60 text-espresso">
                    <IndianRupee size={16} />
                  </span>
                  <span className="text-[11px] font-medium text-ash">Itemized</span>
                </div>
                <p className="mt-4 text-ui font-semibold text-ink">Cost estimate</p>
                <p className="mt-1 text-caption leading-relaxed text-stone">
                  See the factors behind a price range.
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-caption font-semibold text-gold">
                  Explore costs{" "}
                  <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            </div>

            <Link
              href="/patient/compare"
              className="group block rounded-lg border border-hairline bg-canvas p-4 no-underline transition hover:border-stone/50 hover:shadow-card"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-clay">
                    <MapPin size={15} />
                  </span>
                  <div>
                    <p className="text-ui font-semibold text-ink">Care, closer to home</p>
                    <p className="text-caption text-ash">Compare hospitals across 7 cities</p>
                  </div>
                </div>
                <ArrowRight
                  size={15}
                  className="shrink-0 text-stone transition-transform group-hover:translate-x-0.5"
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden="true">
                <span className="h-1.5 rounded-full bg-forest" />
                <span className="h-1.5 rounded-full bg-gold-soft" />
                <span className="h-1.5 rounded-full bg-hairline" />
              </div>
            </Link>

            <Link
              href="/patient/emergency"
              className="mt-3 flex items-start gap-2.5 rounded-md border-l-2 border-error bg-error/5 px-3.5 py-3 no-underline transition hover:bg-error/10"
            >
              <Siren size={14} className="mt-0.5 shrink-0 text-error" />
              <p className="text-caption leading-relaxed text-stone">
                If it may be an emergency, call <strong className="text-ink">112</strong>.
                MediBot is not an emergency service.
              </p>
            </Link>
          </div>
          <p className="mt-3 text-right text-caption text-ash">
            Synthetic pricing data
          </p>
        </div>
      </section>

      <CarePathwaySection />

      <section id="how-it-works" className="relative z-10 border-t border-hairline/40 bg-ink-band/75 text-on-dark backdrop-blur-[2px]">
        <div className="mx-auto max-w-[1240px] px-5 py-20 md:px-8 md:py-24">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-eyebrow uppercase text-gold-soft">
                A practical starting point
              </p>
              <h2 className="mt-3 max-w-[600px] font-display text-[32px] font-light leading-[1.15] text-on-dark sm:text-heading-2">
                Useful tools for the decisions around care.
              </h2>
            </div>
            <p className="max-w-[390px] text-ui leading-relaxed text-mute">
              Check symptoms, compare local hospitals, and estimate treatment costs directly.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map(({ icon: Icon, number, href, title, description, label, badgeClass }) => (
              <Link
                key={number}
                href={href}
                className="group flex flex-col rounded-lg border border-hairline bg-canvas p-6 text-ink no-underline transition hover:-translate-y-0.5 hover:border-forest/50"
              >
                <div className="flex items-center justify-between">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full ${badgeClass}`}>
                    <Icon size={17} />
                  </span>
                  <span className="text-caption font-medium text-ash">{number}</span>
                </div>
                <h3 className="mt-6 text-body font-semibold text-ink no-underline">{title}</h3>
                <p className="mt-2 flex-1 text-ui leading-relaxed text-stone no-underline">
                  {description}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
                  <span className="text-caption font-semibold text-stone no-underline">{label}</span>
                  <Check size={14} className="text-olive" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto grid max-w-[1240px] gap-8 px-5 py-16 md:grid-cols-[1fr_auto] md:items-center md:px-8 md:py-20">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface/90 text-stone">
            <Stethoscope size={19} />
          </span>
          <div>
            <h2 className="font-display text-[24px] font-light leading-snug text-ink">
              A guide for your next conversation, not a substitute for care.
            </h2>
            <p className="mt-2 max-w-[700px] text-ui leading-relaxed text-stone">
              MediBot offers general navigation, not medical diagnosis or
              treatment. Cost ranges are synthetic demonstrations;
              confirm details directly with a qualified provider.
            </p>
          </div>
        </div>
        <Link
          href="/patient"
          className="inline-flex w-fit items-center gap-2 rounded-full bg-stone px-6 py-3 text-button text-on-stone no-underline transition hover:opacity-90"
        >
          Open workspace <ArrowRight size={15} />
        </Link>
      </section>

      <section className="relative z-10 mx-auto max-w-[1240px] px-5 pb-12 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-surface/95 p-4 shadow-card backdrop-blur-[2px] sm:p-5">
          <div className="flex items-center gap-4">
            <Image
              src="/medibot-proto.png"
              alt="MediBot hospital lobby kiosk"
              width={88}
              height={83}
              className="h-16 w-16 shrink-0 rounded-xl border border-hairline object-cover sm:h-[72px] sm:w-[76px]"
            />
            <div>
              <p className="text-[13px] font-semibold text-ink">MediBot Kiosk</p>
              <p className="mt-0.5 text-[12px] text-stone">
                Lobby touchscreen unit for hospitals with Hindi and English voice guidance.
              </p>
            </div>
          </div>
          <Link
            href="/kiosk"
            className="inline-flex items-center gap-2 rounded-full border border-stone bg-canvas px-4 py-2 text-[12px] font-semibold text-stone no-underline transition hover:bg-stone hover:text-on-stone"
          >
            Explore Kiosk <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-hairline/60 bg-ink-band-soft/85 text-on-dark backdrop-blur-[2px]">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-5 pb-20 pt-8 text-caption text-mute md:flex-row md:items-center md:justify-between md:px-8 md:pb-8 md:pr-36">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-display text-[17px] font-light text-on-dark no-underline transition hover:opacity-80">
              MediBot
            </Link>
            <span>· India · English / हिन्दी</span>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/kiosk" className="no-underline transition hover:text-on-dark">
              Kiosk
            </Link>
            <Link href="/patient/discovery" className="no-underline transition hover:text-on-dark">
              Discovery
            </Link>
            <Link href="/patient/estimator" className="no-underline transition hover:text-on-dark">
              Cost Estimator
            </Link>
            <Link href="/patient/partners" className="no-underline transition hover:text-on-dark">
              Partners
            </Link>
            <Link href="/admin" className="inline-flex items-center gap-1.5 no-underline transition hover:text-on-dark">
              <Building2 size={13} /> Hospital Admin
            </Link>
            <Link href="/patient/emergency" className="no-underline transition hover:text-on-dark">
              Emergency 112
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
