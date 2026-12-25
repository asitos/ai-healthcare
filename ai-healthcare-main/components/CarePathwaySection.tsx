"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Bot,
  Building2,
  ClipboardList,
  IndianRupee,
  ShieldCheck,
} from "lucide-react";

const stages = [
  {
    step: "01",
    title: "Multilingual Triage",
    href: "/patient/assistant",
    cta: "Open assistant",
    icon: Bot,
    summary:
      "Describe symptoms in plain English or Hindi. MediBot highlights relevant clinical specialties and urgent red flags without offering a diagnosis.",
    inputs: "Symptom description (text or voice), language preference (EN / HI)",
    logic:
      "Keyword & LLM triage routing maps concerns to clinical specialties and screens for immediate emergency signs.",
    output: "Suggested specialties, preparation questions for a doctor, and 112 escalation when urgent",
    safeguard: "Non-diagnostic guidance only; falls back to local deterministic triage if provider is unavailable.",
  },
  {
    step: "02",
    title: "Itemized Cost Breakdown",
    href: "/patient/estimator",
    cta: "Estimate costs",
    icon: IndianRupee,
    summary:
      "Inspect consultation, diagnostics, procedure, medicine, and follow-up ranges adjusted for city tier, hospital category, and room choice.",
    inputs: "Treatment, city (Tier 2 / Tier 3), hospital category, room type, optional facility",
    logic:
      "Base package costs multiplied by city-tier factor, category factor (Government to Corporate), room factor, and any facility pricing override.",
    output: "5-line itemized min–max INR range with estimate confidence indicator",
    safeguard: "Synthetic indicative rates inspired by CGHS and Ayushman Bharat structures—not official quotes.",
  },
  {
    step: "03",
    title: "Hospital Discovery",
    href: "/patient/discovery",
    cta: "Find facilities",
    icon: Building2,
    summary:
      "Compare hospitals and doctors across seven Indian cities on indicative cost, availability, and distance from your neighborhood.",
    inputs: "City, specialty, facility category, service filter, optional browser geolocation",
    logic:
      "Single-pass directory + server-side treatment estimate with Haversine distance calculation and transparent 40/30/15/15 comparison scoring.",
    output: "Ranked hospital table, consultation fees, emergency flags, and interactive Leaflet map",
    safeguard: "Location stays strictly in the browser session; confirm availability directly with the hospital.",
  },
  {
    step: "04",
    title: "Care Plan",
    href: "/patient/planner",
    cta: "Open planner",
    icon: ClipboardList,
    summary:
      "Organize treatment budgets, record itemized expenses, and set appointment reminders alongside an optional on-device health profile.",
    inputs: "Plan title, treatment, city, budget target, follow-up reminder date, itemized expenses",
    logic:
      "Care plans and expenses persist in SQLite with spent-vs-budget tracking; optional medical history stays consent-gated in localStorage.",
    output: "Budget progress tracker, expense ledger, and device-only health summary",
    safeguard: "Health conditions, allergies, and medicines never leave your browser without explicit user consent.",
  },
];

export function CarePathwaySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsContainerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const ecgRef = useRef<SVGPathElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const cardsContainer = cardsContainerRef.current;
    const ecgPath = ecgRef.current;
    if (!section || !cardsContainer || !ecgPath) return;

    gsap.registerPlugin(ScrollTrigger);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const length = ecgPath.getTotalLength();
    ecgPath.style.strokeDasharray = `${length}`;
    ecgPath.style.strokeDashoffset = prefersReducedMotion ? "0" : `${length}`;

    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.to(ecgPath, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: cardsContainer,
          start: "top 45%",
          end: "bottom 55%",
          scrub: 1.4,
        },
      });

      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        ScrollTrigger.create({
          trigger: card,
          start: "top 42%",
          end: "bottom 42%",
          onEnter: () => setActiveIndex(index),
          onEnterBack: () => setActiveIndex(index),
        });
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const activeStage = stages[activeIndex];
  const ActiveIcon = activeStage.icon;

  return (
    <section
      id="care-pathway-scroll"
      ref={sectionRef}
      className="relative z-10 border-t border-hairline text-ink"
    >
      <div className="mx-auto max-w-[1240px] px-5 py-20 md:px-8 md:py-24">
        <div className="mb-12 max-w-[640px]">
          <p className="text-eyebrow uppercase text-stone">
            Symptoms → Cost → Care
          </p>
          <h2 className="mt-3 font-display text-[32px] font-light leading-[1.15] text-ink sm:text-heading-2">
            One continuous pathway from first question to follow-up.
          </h2>
        </div>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-start">
          <div className="relative pl-10 sm:pl-14">
            <svg
              aria-hidden="true"
              viewBox="0 0 28 760"
              preserveAspectRatio="none"
              className="pointer-events-none absolute bottom-4 left-0 top-2 h-[calc(100%-1.5rem)] w-7"
            >
              <path
                d="M14 0 V120 L22 140 L6 168 L24 196 L10 214 L14 230 V330 L22 350 L6 378 L24 406 L10 424 L14 440 V540 L22 560 L6 588 L24 616 L10 634 L14 650 V760"
                fill="none"
                stroke="var(--color-hairline)"
                strokeWidth="1.5"
              />
              <path
                ref={ecgRef}
                id="care-pathway-ecg"
                d="M14 0 V120 L22 140 L6 168 L24 196 L10 214 L14 230 V330 L22 350 L6 378 L24 406 L10 424 L14 440 V540 L22 560 L6 588 L24 616 L10 634 L14 650 V760"
                fill="none"
                stroke="var(--color-forest)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div ref={cardsContainerRef} className="space-y-6">
              {stages.map((stage, index) => {
                const isActive = index === activeIndex;
                return (
                  <article
                    key={stage.step}
                    ref={(el) => {
                      cardRefs.current[index] = el;
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`rounded-lg border p-6 shadow-card backdrop-blur-[2px] transition md:p-7 ${
                      isActive
                        ? "border-forest/50 bg-surface/95"
                        : "border-hairline bg-surface/85 hover:border-stone/40"
                    }`}
                  >
                    <span className="text-eyebrow uppercase text-gold">
                      Step {stage.step}
                    </span>
                    <h3 className="mt-2 font-display text-[26px] font-light leading-snug text-ink">
                      {stage.title}
                    </h3>
                    <p className="mt-2.5 text-ui leading-relaxed text-stone">
                      {stage.summary}
                    </p>
                    <Link
                      href={stage.href}
                      className="mt-4 inline-flex items-center gap-1.5 text-caption font-semibold text-forest transition hover:underline"
                    >
                      {stage.cta} <ArrowRight size={13} />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>

          <aside className="lg:sticky lg:top-20">
            <div className="rounded-lg border border-hairline bg-surface/95 p-6 shadow-card backdrop-blur-sm md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                <div>
                  <p className="text-eyebrow uppercase text-stone">
                    Flow context & architecture
                  </p>
                  <p className="mt-1 text-caption text-ash">
                    Detailed specification for each stage of care navigation
                  </p>
                </div>
                <div className="flex gap-1.5" role="tablist" aria-label="Flow steps">
                  {stages.map((stage, index) => (
                    <button
                      key={stage.step}
                      type="button"
                      role="tab"
                      aria-selected={index === activeIndex}
                      onClick={() => setActiveIndex(index)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        index === activeIndex
                          ? "bg-stone text-on-stone"
                          : "border border-hairline bg-canvas text-stone hover:border-stone"
                      }`}
                    >
                      {stage.step}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-pale/60 text-forest">
                  <ActiveIcon size={18} />
                </span>
                <div>
                  <span className="text-caption font-semibold uppercase tracking-wider text-gold">
                    Stage {activeStage.step} of 04
                  </span>
                  <h3 className="mt-0.5 font-display text-[26px] font-light leading-tight text-ink">
                    {activeStage.title}
                  </h3>
                </div>
              </div>

              <dl className="mt-5 space-y-3.5 text-ui">
                <div className="rounded-md border border-hairline bg-canvas/85 p-3.5">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-ash">
                    Inputs collected
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink">{activeStage.inputs}</dd>
                </div>
                <div className="rounded-md border border-hairline bg-canvas/85 p-3.5">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-ash">
                    How MediBot processes it
                  </dt>
                  <dd className="mt-1 leading-relaxed text-stone">{activeStage.logic}</dd>
                </div>
                <div className="rounded-md border border-hairline bg-canvas/85 p-3.5">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-ash">
                    What you receive
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink">{activeStage.output}</dd>
                </div>
              </dl>

              <div className="mt-4 flex items-start gap-2.5 rounded-md border border-hairline bg-sage-pale/25 p-3.5 text-caption leading-relaxed text-stone">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-forest" />
                <span>{activeStage.safeguard}</span>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
                <span className="text-caption text-ash">
                  {activeIndex === 0
                    ? "Step 1 · Intake"
                    : activeIndex === 1
                      ? "Step 2 · Transparency"
                      : activeIndex === 2
                        ? "Step 3 · Matching"
                        : "Step 4 · Continuity"}
                </span>
                <Link
                  href={activeStage.href}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-on-primary transition hover:opacity-90"
                >
                  {activeStage.cta} <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
