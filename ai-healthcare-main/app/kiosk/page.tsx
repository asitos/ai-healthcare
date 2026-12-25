"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { BackgroundDna } from "@/components/BackgroundDna";
import { InteractiveDotBackground } from "@/components/InteractiveDotBackground";
import { ThemeToggle } from "@/components/theme-toggle";
import { readJson } from "@/lib/json";
import type { Hospital } from "@/lib/types";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Languages,
  LoaderCircle,
  MapPin,
  MessageSquare,
  Mic,
  QrCode,
  Receipt,
  Siren,
} from "lucide-react";

const capabilities = [
  {
    feature: "Voice assistant (HI/EN)",
    detail: "Hands-free spoken symptom intake and care navigation in Hindi and English.",
  },
  {
    feature: "Hospital navigation",
    detail: "Clear wing, floor, OPD block, billing counter, and lab directions.",
  },
  {
    feature: "Doctor discovery",
    detail: "Available specialists, schedules, and OPD consultation fees on site.",
  },
  {
    feature: "Cost transparency",
    detail: "Indicative INR cost ranges by treatment, category, and room type.",
  },
  {
    feature: "Appointment assistance",
    detail: "OPD token request, callback enquiry submission, and counter routing.",
  },
  {
    feature: "Emergency assistance",
    detail: "Immediate trauma bay directions, local hospital helpline, and 112 notice.",
  },
  {
    feature: "Accessibility",
    detail: "Large high-contrast touch tiles paired with bilingual audio output.",
  },
  {
    feature: "QR handoff",
    detail: "Scan on the kiosk screen to open directions and estimates on your phone.",
  },
];

type KioskTileId = "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08";

const kioskTiles: Array<{
  id: KioskTileId;
  icon: typeof Calendar;
  labelEn: string;
  labelHi: string;
  headingEn: string;
  headingHi: string;
  detailEn: string;
  detailHi: string;
  href: string;
  ctaEn: string;
  ctaHi: string;
}> = [
  {
    id: "01",
    icon: Calendar,
    labelEn: "Appointments",
    labelHi: "अपॉइंटमेंट",
    headingEn: "OPD Booking & Callback Desk",
    headingHi: "ओपीडी बुकिंग और कॉल-बैक सहायता",
    detailEn: "Select department, check morning OPD slots, and request a callback slip.",
    detailHi: "विभाग चुनें, ओपीडी समय देखें और पंजीकरण सहायता प्राप्त करें।",
    href: "#request-unit",
    ctaEn: "Request callback",
    ctaHi: "कॉल-बैक अनुरोध",
  },
  {
    id: "02",
    icon: Building2,
    labelEn: "Departments",
    labelHi: "विभाग सूची",
    headingEn: "OPD Counters & Specialty Wings",
    headingHi: "ओपीडी काउंटर और विशेषज्ञ विभाग",
    detailEn: "General Medicine (Block A), Orthopaedics (Floor 2), Ophthalmology (Block B).",
    detailHi: "सामान्य चिकित्सा (ब्लॉक A), हड्डी रोग (मंजिल 2), नेत्र विभाग (ब्लॉक B)।",
    href: "/patient/discovery",
    ctaEn: "Browse specialists",
    ctaHi: "डॉक्टर देखें",
  },
  {
    id: "03",
    icon: MapPin,
    labelEn: "Hospital Map",
    labelHi: "अस्पताल मानचित्र",
    headingEn: "Floor Directory & Diagnostics Route",
    headingHi: "मंजिल निर्देश और जांच कक्ष मार्ग",
    detailEn: "Pharmacy counter 20m left, Sample collection Desk 4 straight ahead.",
    detailHi: "फार्मेसी बाईं ओर 20 मीटर, सैंपल कलेक्शन डेस्क 4 सामने।",
    href: "/patient/discovery",
    ctaEn: "View facility map",
    ctaHi: "मानचित्र खोलें",
  },
  {
    id: "04",
    icon: Receipt,
    labelEn: "Medical Billing",
    labelHi: "चिकित्सा खर्च",
    headingEn: "Indicative Package & Room Estimates",
    headingHi: "अनुमानित पैकेज और कमरे का खर्च",
    detailEn: "Compare General, Semi-private, and Private ranges before admission.",
    detailHi: "भर्ती से पहले जनरल, सेमी-प्राइवेट और प्राइवेट वार्ड का अनुमान देखें।",
    href: "/patient/estimator",
    ctaEn: "Open cost estimator",
    ctaHi: "खर्च अनुमान देखें",
  },
  {
    id: "05",
    icon: Mic,
    labelEn: "Voice Assistant",
    labelHi: "आवाज़ सहायक",
    headingEn: "Bilingual Voice Triage",
    headingHi: "हिंदी व अंग्रेज़ी आवाज़ मार्गदर्शन",
    detailEn: "Tap to speak symptoms and hear which outpatient clinic to visit.",
    detailHi: "बोलकर लक्षण बताएं और सही ओपीडी विभाग की जानकारी सुनें।",
    href: "/patient/assistant",
    ctaEn: "Launch voice guide",
    ctaHi: "सहायक खोलें",
  },
  {
    id: "06",
    icon: MessageSquare,
    labelEn: "Chat Assistant",
    labelHi: "चैट सहायक",
    headingEn: "Step-by-Step Care Navigation",
    headingHi: "क्रमबद्ध देखभाल मार्गदर्शन",
    detailEn: "Ask preparation questions and review non-diagnostic guidance cleanly.",
    detailHi: "जांच या डॉक्टर से मिलने की तैयारी से जुड़े सामान्य प्रश्न पूछें।",
    href: "/patient/assistant",
    ctaEn: "Open chat",
    ctaHi: "चैट शुरू करें",
  },
  {
    id: "07",
    icon: Siren,
    labelEn: "Emergency Help",
    labelHi: "आपातकालीन मदद",
    headingEn: "Trauma Bay & 112 Escalation",
    headingHi: "ट्रॉमा केंद्र और 112 आपातकालीन सेवा",
    detailEn: "Urgent cases go directly to Casualty Gate 1. Call 112 for ambulance dispatch.",
    detailHi: "गंभीर स्थिति में तुरंत कैज़ुअल्टी गेट 1 पर जाएं या 112 पर कॉल करें।",
    href: "/patient/emergency",
    ctaEn: "Emergency contacts",
    ctaHi: "आपातकालीन नंबर",
  },
  {
    id: "08",
    icon: Languages,
    labelEn: "Language",
    labelHi: "भाषा बदलें",
    headingEn: "Switch Screen Language (EN / HI)",
    headingHi: "स्क्रीन भाषा बदलें (EN / हिन्दी)",
    detailEn: "Screen text and voice prompts switch between English and Hindi immediately.",
    detailHi: "स्क्रीन के सभी विकल्प और आवाज़ निर्देश तुरंत हिंदी और अंग्रेज़ी में बदलते हैं।",
    href: "/patient",
    ctaEn: "Open web workspace",
    ctaHi: "वेब पोर्टल खोलें",
  },
];

export default function KioskPage() {
  const [selectedTileId, setSelectedTileId] = useState<KioskTileId>("01");
  const [kioskLang, setKioskLang] = useState<"en" | "hi">("en");
  const [clock, setClock] = useState("--:--");
  const [facilities, setFacilities] = useState<Hospital[]>([]);
  const [hospitalId, setHospitalId] = useState("hamidia-bhopal");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      setClock(`${hh}:${mm}`);
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    fetch("/api/facilities")
      .then((res) =>
        readJson<{ facilities: Hospital[] }>(res, "Facilities could not be loaded."),
      )
      .then((data) => {
        setFacilities(data.facilities);
        setHospitalId((current) =>
          data.facilities.length > 0 &&
          !data.facilities.some((f) => f.id === current)
            ? data.facilities[0].id
            : current,
        );
      })
      .catch(() => {});
  }, []);

  const activeTile =
    kioskTiles.find((tile) => tile.id === selectedTileId) ?? kioskTiles[0];
  const ActiveTileIcon = activeTile.icon;

  function handleTileSelect(id: KioskTileId) {
    setSelectedTileId(id);
    if (id === "08") {
      setKioskLang((current) => (current === "en" ? "hi" : "en"));
    }
  }

  async function submitPilotEnquiry(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSubmittedId("");
    try {
      const cleanNotes = notes.trim();
      const result = await readJson<{ id: string }>(
        await fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hospitalId,
            patientName: contactName.trim(),
            patientPhone: contactPhone.trim(),
            message: cleanNotes
              ? `Kiosk pilot unit request: ${cleanNotes}`
              : "Kiosk pilot unit request",
          }),
        }),
        "Could not submit kiosk pilot request.",
      );
      setSubmittedId(result.id);
      setContactName("");
      setContactPhone("");
      setNotes("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not submit kiosk pilot request.",
      );
    } finally {
      setBusy(false);
    }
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
              Hospital Kiosk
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
          <Link
            href="/patient"
            className="hidden items-center gap-1.5 rounded-full border border-stone bg-canvas px-4 py-2 text-[12px] font-semibold text-stone no-underline transition hover:bg-stone hover:text-on-stone sm:inline-flex"
          >
            Open web app <ArrowRight size={14} />
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-14 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:py-20">
        <div>
          <p className="text-eyebrow uppercase text-forest">
            Lobby touchscreen hardware
          </p>
          <h1 className="mt-3 font-display text-[40px] font-light leading-[1.08] tracking-tight text-ink sm:text-[52px]">
            MediBot Kiosk
          </h1>
          <p className="mt-4 max-w-[520px] text-body-sm leading-relaxed text-stone sm:text-body">
            Bilingual lobby terminal for hospital navigation, doctor schedules, cost estimates, and mobile QR handoff.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#request-unit"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3.5 text-button text-white no-underline transition hover:bg-[#185c47]"
            >
              Request unit <ArrowRight size={15} />
            </a>
            <Link
              href="/patient"
              className="inline-flex items-center gap-2 rounded-full border border-stone bg-canvas px-6 py-3.5 text-button text-stone no-underline transition hover:bg-stone hover:text-on-stone"
            >
              Open web app <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[500px] md:ml-auto">
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface/95 p-3 shadow-card backdrop-blur-[2px]">
            <Image
              src="/medibot-proto.png"
              alt="MediBot Kiosk hospital lobby touchscreen unit"
              width={1280}
              height={1209}
              priority
              className="h-auto w-full rounded-xl object-cover"
            />
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-[1240px] px-5 pb-14 md:px-8">
        <div className="mb-5">
          <p className="text-eyebrow uppercase text-stone">Capabilities</p>
          <h2 className="mt-2 font-display text-[28px] font-light text-ink sm:text-[34px]">
            Built for front-desk triage and patient flow
          </h2>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-white/95 shadow-card backdrop-blur-[2px]">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-line bg-canvas text-[10px] uppercase tracking-wider text-muted">
                <th className="w-[34%] px-5 py-3.5 font-semibold">Capability</th>
                <th className="px-5 py-3.5 font-semibold">Hospital lobby function</th>
              </tr>
            </thead>
            <tbody>
              {capabilities.map((row) => (
                <tr key={row.feature} className="border-t border-line">
                  <td className="px-5 py-3.5 font-semibold text-ink">{row.feature}</td>
                  <td className="px-5 py-3.5 text-stone">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-[1240px] px-5 pb-16 md:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-eyebrow uppercase text-stone">Touchscreen interface</p>
            <h2 className="mt-2 font-display text-[28px] font-light text-ink sm:text-[34px]">
              Interactive kiosk screen mockup
            </h2>
          </div>
          <p className="text-[11px] text-muted">
            Click any tile (01 to 08) to inspect screen behavior
          </p>
        </div>

        <div className="mx-auto max-w-[820px] rounded-2xl border border-hairline bg-ink-band-soft p-5 text-on-dark shadow-card md:p-7">
          <div className="mb-5 border-b border-white/10 pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/medibot-icon.png"
                  alt=""
                  width={30}
                  height={30}
                  className="h-7 w-7 shrink-0 object-contain"
                />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-on-dark">
                    MEDIBOT
                  </p>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-mute">
                    HOSPITAL ASSISTANCE SYSTEM
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  aria-label="Current kiosk time"
                  className="font-mono text-[13px] font-medium tabular-nums text-on-dark/90"
                >
                  {clock}
                </span>
                <button
                  type="button"
                  onClick={() => setKioskLang((current) => (current === "en" ? "hi" : "en"))}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-on-dark transition hover:bg-white/10"
                >
                  <Languages size={13} />
                  {kioskLang === "en" ? "EN / हिन्दी" : "हिन्दी / EN"}
                </button>
              </div>
            </div>

            <div className="mt-4">
              <p className="font-display text-[22px] font-light leading-tight text-on-dark">
                {kioskLang === "en" ? "Welcome" : "स्वागत है"}
              </p>
              <p className="mt-1 text-[12px] text-mute">
                {kioskLang === "en"
                  ? "How can we help you today?"
                  : "आज हम आपकी क्या मदद कर सकते हैं?"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {kioskTiles.map((tile) => {
              const Icon = tile.icon;
              const isSelected = tile.id === selectedTileId;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleTileSelect(tile.id)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-sage bg-forest/35 text-on-dark"
                      : "border-white/10 bg-white/5 text-on-dark hover:border-white/25 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-wider text-gold-soft">
                      {tile.id}
                    </span>
                    <Icon size={17} className={isSelected ? "text-sage-pale" : "text-mute"} />
                  </div>
                  <p className="mt-4 text-[13px] font-semibold">
                    {kioskLang === "en" ? tile.labelEn : tile.labelHi}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
            <span>YOUR HOSPITAL · YOUR GUIDE</span>
            <span>SIMPLE. FAST. HELPFUL.</span>
          </div>
        </div>

        <div className="mx-auto mt-4 flex max-w-[820px] flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-ink-band-soft p-4 text-on-dark shadow-card sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest/50 text-sage-pale">
              <ActiveTileIcon size={18} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-soft">
                Module {activeTile.id}
              </p>
              <p className="mt-0.5 text-[14px] font-semibold text-on-dark">
                {kioskLang === "en" ? activeTile.headingEn : activeTile.headingHi}
              </p>
              <p className="mt-1 text-[12px] text-mute">
                {kioskLang === "en" ? activeTile.detailEn : activeTile.detailHi}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[10px] text-mute">
              <QrCode size={13} /> QR sync
            </span>
            <Link
              href={activeTile.href}
              className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-4 py-2 text-[11px] font-semibold text-stone no-underline transition hover:bg-surface"
            >
              {kioskLang === "en" ? activeTile.ctaEn : activeTile.ctaHi} <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </section>

      <section id="request-unit" className="relative z-10 mx-auto max-w-[1240px] px-5 pb-20 md:px-8">
        <div className="grid gap-6 rounded-2xl border border-line bg-white/95 p-6 shadow-card backdrop-blur-[2px] md:grid-cols-[0.9fr_1.1fr] md:p-8">
          <div>
            <p className="text-eyebrow uppercase text-forest">Hospital deployment</p>
            <h2 className="mt-2 font-display text-[28px] font-light text-ink">
              Request a pilot unit
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-stone">
              Submit your hospital facility details and callback number. Submissions route directly into the hospital admin enquiries inbox.
            </p>
          </div>

          <form onSubmit={submitPilotEnquiry} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[11px] text-red-700">
                {error}
              </p>
            )}
            {submittedId && (
              <p role="status" className="flex items-center gap-2 rounded-xl bg-mint px-3 py-2 text-[11px] text-forest">
                <CheckCircle2 size={15} /> Pilot request saved ({submittedId.slice(0, 8)}). Track it inside /admin/enquiries.
              </p>
            )}

            <label className="block text-[11px] font-semibold text-stone">
              Hospital facility
              <select
                value={hospitalId}
                onChange={(event) => setHospitalId(event.target.value)}
                required
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink outline-none focus:border-forest"
              >
                {facilities.length === 0 ? (
                  <option value="hamidia-bhopal">Hamidia Hospital (Bhopal)</option>
                ) : (
                  facilities.map((facility) => (
                    <option key={facility.id} value={facility.id}>
                      {facility.name} ({facility.city})
                    </option>
                  ))
                )}
              </select>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-[11px] font-semibold text-stone">
                Contact name
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(event) => setContactName(event.target.value)}
                  placeholder="Dr. Rajesh Sharma"
                  className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink outline-none focus:border-forest"
                />
              </label>

              <label className="block text-[11px] font-semibold text-stone">
                Phone number
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                  placeholder="+91 98260 12345"
                  className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink outline-none focus:border-forest"
                />
              </label>
            </div>

            <label className="block text-[11px] font-semibold text-stone">
              Deployment notes
              <textarea
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="OPD lobby placement, preferred unit count, or department focus"
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink outline-none focus:border-forest"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-[12px] font-semibold text-white transition hover:bg-[#185c47] disabled:opacity-50"
            >
              {busy ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" /> Submitting…
                </>
              ) : (
                <>
                  Submit pilot enquiry <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>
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
            <Link href="/patient" className="no-underline transition hover:text-on-dark">
              Web App
            </Link>
            <Link href="/patient/discovery" className="no-underline transition hover:text-on-dark">
              Discovery
            </Link>
            <Link href="/admin/login" className="no-underline transition hover:text-on-dark">
              Hospital Admin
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
