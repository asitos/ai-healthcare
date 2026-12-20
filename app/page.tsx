import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  Bot,
  Building2,
  Check,
  HeartPulse,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
  WalletCards,
} from "lucide-react";

export const metadata: Metadata = {
  title: "AarogyaPath | A clearer path to care",
  description:
    "Explore care options, understand indicative costs, and plan your next steps with AarogyaPath.",
};

const tools = [
  {
    icon: Bot,
    number: "01",
    title: "Start with a question",
    description:
      "Get general care-navigation guidance in English or Hindi, with clear reminders to consult a clinician.",
    label: "Bilingual assistant",
  },
  {
    icon: IndianRupee,
    number: "02",
    title: "Understand the costs",
    description:
      "See an itemized indicative range shaped by city tier, facility category, and room type.",
    label: "Transparent estimates",
  },
  {
    icon: MapPin,
    number: "03",
    title: "Explore nearby care",
    description:
      "Browse synthetic hospital and doctor listings, compare options, and view facilities on a map.",
    label: "Local discovery",
  },
  {
    icon: WalletCards,
    number: "04",
    title: "Plan the next step",
    description:
      "Keep a simple care budget, track planned expenses, and note upcoming appointments.",
    label: "Personal planning",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#0b1114] text-[#e6edef]">
      <header className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between border-b border-[#263438] px-5 md:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="AarogyaPath home">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#176653] text-white">
            <HeartPulse size={19} />
          </span>
          <span>
            <span className="block text-[15px] font-semibold tracking-tight">AarogyaPath</span>
            <span className="block text-[9px] font-medium uppercase tracking-[0.18em] text-[#839396]">
              Care, with clarity
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-3 text-[11px] font-medium sm:gap-6">
          <a href="#how-it-works" className="hidden text-[#aebcbe] transition hover:text-white sm:block">
            How it works
          </a>
          <Link
            href="/admin"
            className="hidden text-[#aebcbe] transition hover:text-white sm:block"
          >
            For care teams
          </Link>
          <Link
            href="/patient"
            className="inline-flex items-center gap-2 rounded-md border border-[#365047] bg-[#14251f] px-3.5 py-2.5 text-[#8de0c2] transition hover:border-[#65d8b5] hover:bg-[#19352b]"
          >
            Open the app <ArrowRight size={14} />
          </Link>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-20 pt-16 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:pb-28 md:pt-24">
        <div className="pointer-events-none absolute -left-48 top-8 h-[470px] w-[470px] rounded-full bg-[#1c614b]/15 blur-[120px]" />
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 border border-[#355247] bg-[#12201c] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8de0c2]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#65d8b5]" />
            A healthcare navigator for India
          </div>
          <h1 className="max-w-[680px] text-[42px] font-semibold leading-[1.07] tracking-[-0.045em] text-[#f1f5f5] sm:text-[52px] lg:text-[62px]">
            Make your next
            <br />
            healthcare step
            <br />
            <span className="text-[#65d8b5]">with more clarity.</span>
          </h1>
          <p className="mt-6 max-w-[540px] text-[14px] leading-7 text-[#a4b2b5] sm:text-[15px]">
            Explore care options, understand indicative costs, and organize what
            comes next—in one calm, practical place.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/patient"
              className="inline-flex items-center gap-2 rounded-md bg-[#65d8b5] px-5 py-3 text-[12px] font-semibold text-[#082019] transition hover:bg-[#84e7c9]"
            >
              Explore patient tools <ArrowRight size={15} />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-md border border-[#344246] px-5 py-3 text-[12px] font-semibold text-[#d0d9da] transition hover:border-[#637579] hover:bg-[#121a1e]"
            >
              See how it works <ArrowDown size={14} />
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-[#839396]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-[#65d8b5]" /> No diagnosis
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AudioLines size={13} className="text-[#65d8b5]" /> English + हिन्दी
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={13} className="text-[#65d8b5]" /> Synthetic demo data
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[510px] md:ml-auto">
          <div className="absolute -right-7 -top-8 h-32 w-32 border-r border-t border-[#365047]" />
          <div className="absolute -bottom-7 -left-7 h-32 w-32 border-b border-l border-[#365047]" />
          <div className="relative border border-[#2b393d] bg-[#10181b] p-3 shadow-[0_30px_90px_rgba(0,0,0,0.35)] sm:p-5">
            <div className="flex items-center justify-between border-b border-[#263438] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#173b30] text-[#80dfbd]">
                  <HeartPulse size={16} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-[#e6edef]">Your care workspace</p>
                  <p className="mt-0.5 text-[9px] text-[#839396]">A clear view of your options</p>
                </div>
              </div>
              <span className="border border-[#365047] px-2 py-1 text-[8px] font-semibold uppercase tracking-wider text-[#8de0c2]">
                Demo
              </span>
            </div>

            <div className="grid gap-3 py-4 sm:grid-cols-2">
              <div className="border border-[#29373b] bg-[#141e21] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#1b302c] text-[#74d5b3]">
                    <Bot size={16} />
                  </span>
                  <span className="text-[9px] text-[#839396]">EN · हिं</span>
                </div>
                <p className="mt-4 text-[11px] font-semibold">Care guidance</p>
                <p className="mt-1 text-[9px] leading-relaxed text-[#91a1a4]">
                  Find a helpful next step—not a diagnosis.
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-[9px] font-medium text-[#72d5b3]">
                  Ask a question <ArrowRight size={11} />
                </div>
              </div>
              <div className="border border-[#29373b] bg-[#141e21] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#1d2732] text-[#9db9eb]">
                    <IndianRupee size={16} />
                  </span>
                  <span className="text-[9px] text-[#839396]">Itemized</span>
                </div>
                <p className="mt-4 text-[11px] font-semibold">Cost estimate</p>
                <p className="mt-1 text-[9px] leading-relaxed text-[#91a1a4]">
                  See the factors behind a price range.
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-[9px] font-medium text-[#72d5b3]">
                  Explore costs <ArrowRight size={11} />
                </div>
              </div>
            </div>

            <div className="border border-[#29373b] bg-[#141e21] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#29261f] text-[#e6b968]">
                    <MapPin size={15} />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold">Care, closer to home</p>
                    <p className="mt-1 text-[9px] text-[#839396]">Browse facilities and specialties</p>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-[#72d5b3]" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden="true">
                <span className="h-1 bg-[#24483d]" />
                <span className="h-1 bg-[#54c6a4]" />
                <span className="h-1 bg-[#263438]" />
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 border-l-2 border-[#b45a4e] bg-[#211817] px-3 py-2.5">
              <Siren size={13} className="mt-0.5 shrink-0 text-[#ef9386]" />
              <p className="text-[9px] leading-relaxed text-[#c5a5a0]">
                If it may be an emergency, call <strong className="text-[#f0b0a7]">112</strong>.
                AarogyaPath is not an emergency service.
              </p>
            </div>
          </div>
          <p className="mt-3 text-right text-[9px] text-[#718184]">
            Illustrative interface · synthetic data only
          </p>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-[#263438] bg-[#0e1518]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 md:px-8 md:py-20">
          <div className="mb-9 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#65d8b5]">
                A practical starting point
              </p>
              <h2 className="mt-3 max-w-[600px] text-[25px] font-semibold tracking-tight text-[#edf2f2] sm:text-[30px]">
                Useful tools for the decisions around care.
              </h2>
            </div>
            <p className="max-w-[390px] text-[11px] leading-relaxed text-[#91a1a4]">
              From a first question to comparing options, keep the information
              you need in one place.
            </p>
          </div>

          <div className="grid border-l border-t border-[#29373b] sm:grid-cols-2 lg:grid-cols-4">
            {tools.map(({ icon: Icon, number, title, description, label }) => (
              <article
                key={number}
                className="group border-b border-r border-[#29373b] bg-[#10181b] p-5 transition hover:bg-[#141f21] sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center border border-[#365047] bg-[#14231e] text-[#7bdcbb]">
                    <Icon size={17} />
                  </span>
                  <span className="font-mono text-[10px] text-[#647578]">{number}</span>
                </div>
                <h3 className="mt-6 text-[13px] font-semibold text-[#e6edef]">{title}</h3>
                <p className="mt-2 min-h-[58px] text-[10px] leading-relaxed text-[#91a1a4]">
                  {description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#29373b] pt-3">
                  <span className="text-[9px] font-medium text-[#78d8b8]">{label}</span>
                  <Check size={13} className="text-[#56746a] transition group-hover:text-[#65d8b5]" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1240px] gap-8 px-5 py-14 md:grid-cols-[1fr_auto] md:items-center md:px-8 md:py-16">
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#365047] bg-[#14231e] text-[#7bdcbb]">
            <Stethoscope size={18} />
          </span>
          <div>
            <h2 className="text-[14px] font-semibold text-[#e6edef]">
              A guide for your next conversation—not a substitute for care.
            </h2>
            <p className="mt-2 max-w-[700px] text-[10px] leading-relaxed text-[#91a1a4]">
              AarogyaPath offers general navigation, not medical diagnosis or
              treatment. Listings and cost ranges are synthetic demonstrations;
              confirm details directly with a qualified provider.
            </p>
          </div>
        </div>
        <Link
          href="/patient"
          className="inline-flex w-fit items-center gap-2 border border-[#365047] px-4 py-2.5 text-[11px] font-semibold text-[#8de0c2] transition hover:bg-[#14231e]"
        >
          Enter AarogyaPath <ArrowRight size={14} />
        </Link>
      </section>

      <footer className="border-t border-[#263438]">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-5 text-[9px] text-[#718184] sm:flex-row sm:items-center sm:justify-between md:px-8">
          <span>AarogyaPath · Healthcare navigation prototype</span>
          <div className="flex items-center gap-4">
            <Link href="/patient/emergency" className="transition hover:text-[#e6edef]">
              Emergency information
            </Link>
            <Link href="/admin" className="inline-flex items-center gap-1 transition hover:text-[#e6edef]">
              <Building2 size={11} /> Care teams
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
