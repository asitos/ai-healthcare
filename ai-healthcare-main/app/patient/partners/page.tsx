"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { readJson } from "@/lib/json";
import type { City, Partner, PartnerType } from "@/lib/types";
import {
  CheckCircle2,
  FlaskConical,
  HeartHandshake,
  LoaderCircle,
  MapPin,
  PhoneCall,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";

const typeTabs: Array<{ value: "" | PartnerType; label: string }> = [
  { value: "", label: "All" },
  { value: "lab", label: "Diagnostic Labs" },
  { value: "pharmacy", label: "Pharmacies" },
  { value: "service", label: "Service Providers" },
];

const typeMeta: Record<
  PartnerType,
  { label: string; icon: typeof FlaskConical; badgeClass: string }
> = {
  lab: {
    label: "Diagnostic Lab",
    icon: FlaskConical,
    badgeClass: "bg-sage-pale/60 text-forest",
  },
  pharmacy: {
    label: "Pharmacy",
    icon: Pill,
    badgeClass: "bg-gold-pale/50 text-espresso",
  },
  service: {
    label: "Service Provider",
    icon: Truck,
    badgeClass: "bg-surface-grey text-stone",
  },
};

export default function PatientPartnersPage() {
  const [cities, setCities] = useState<City[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [city, setCity] = useState("");
  const [type, setType] = useState<"" | PartnerType>("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<PartnerType>("lab");
  const [formCity, setFormCity] = useState("Bhopal");
  const [formAddress, setFormAddress] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formServices, setFormServices] = useState("");
  const [formPriceTier, setFormPriceTier] = useState("Standard");
  const [formNotes, setFormNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedPartner, setSubmittedPartner] = useState<Partner | null>(null);

  useEffect(() => {
    fetch("/api/healthcare")
      .then((res) =>
        readJson<{ cities: City[] }>(res, "Cities could not be loaded."),
      )
      .then((data) => {
        setCities(data.cities);
        if (data.cities[0]) setFormCity(data.cities[0].name);
      })
      .catch(() => {});
  }, []);

  const loadPartners = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (city) params.set("city", city);
      if (type) params.set("type", type);
      if (verifiedOnly) params.set("verifiedOnly", "true");
      if (query.trim()) params.set("q", query.trim());
      const data = await readJson<{ partners: Partner[] }>(
        await fetch(`/api/partners?${params}`),
        "Partner listings could not be loaded.",
      );
      setPartners(data.partners);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Partner listings could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [city, type, verifiedOnly, query]);

  useEffect(() => {
    void loadPartners();
  }, [loadPartners]);

  async function submitOnboarding(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const services = formServices
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const result = await readJson<{ partner: Partner }>(
        await fetch("/api/partners", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formName.trim(),
            type: formType,
            city: formCity,
            address: formAddress.trim(),
            phone: formPhone.trim(),
            services,
            priceTier: formPriceTier,
            notes: formNotes.trim(),
          }),
        }),
        "Partner application could not be submitted.",
      );
      setSubmittedPartner(result.partner);
      setFormName("");
      setFormAddress("");
      setFormPhone("");
      setFormServices("");
      setFormNotes("");
      await loadPartners();
    } catch (requestError) {
      setSubmitError(
        requestError instanceof Error
          ? requestError.message
          : "Partner application could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Trusted diagnostic labs, pharmacies & care support."
      subtitle="Browse verified partners across cities for tests, medication refills, physiotherapy, and home care."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Partner category">
          {typeTabs.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              role="tab"
              aria-selected={type === tab.value}
              onClick={() => setType(tab.value)}
              className={`rounded-full px-4 py-2 text-[11px] font-semibold transition ${
                type === tab.value
                  ? "bg-stone text-on-stone"
                  : "border border-hairline bg-canvas text-stone hover:border-stone"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmittedPartner(null);
            setSubmitError("");
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[11px] font-semibold text-on-primary transition hover:opacity-90"
        >
          <Plus size={14} /> Become a Partner
        </button>
      </div>

      <div className="mb-5 grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
        <label className="block text-[10px] font-semibold text-stone">
          Search partner or service
          <div className="relative mt-1.5">
            <Search
              size={13}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ash"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. HbA1c, MRI, insulin, physiotherapy"
              className="w-full rounded-xl border border-line bg-white py-2 pl-8 pr-3 text-[11px] text-ink outline-none focus:border-forest"
            />
          </div>
        </label>
        <label className="block text-[10px] font-semibold text-stone">
          City
          <select
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
          >
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} · {c.tier}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3.5 py-2.5 text-[11px] font-semibold text-stone">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(event) => setVerifiedOnly(event.target.checked)}
            className="accent-forest"
          />
          Verified only
        </label>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-[10px] text-red-700">
          {error}
        </p>
      )}
      {loading && (
        <div className="mb-4 flex items-center gap-2 text-[11px] text-muted">
          <LoaderCircle size={14} className="animate-spin" /> Loading partner network…
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {partners.map((partner) => {
          const meta = typeMeta[partner.type];
          const Icon = meta.icon;
          return (
            <article
              key={partner.id}
              className="rounded-2xl border border-line bg-white p-5 shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.badgeClass}`}
                  >
                    <Icon size={17} />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-[13px] font-semibold text-ink">
                        {partner.name}
                      </h2>
                      {partner.isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[9px] font-semibold text-forest">
                          <ShieldCheck size={11} /> Verified
                        </span>
                      )}
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                      <MapPin size={11} /> {partner.city} · {meta.label}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-canvas px-2.5 py-1 text-[9px] font-semibold text-stone">
                  {partner.priceTier}
                </span>
              </div>

              <p className="mt-3 text-[10px] text-stone">{partner.address}</p>
              {partner.notes && (
                <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
                  {partner.notes}
                </p>
              )}

              {partner.services.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {partner.services.map((service) => (
                    <span
                      key={service}
                      className="rounded-full bg-canvas px-2.5 py-1 text-[9px] text-stone"
                    >
                      {service}
                    </span>
                  ))}
                </div>
              )}

              {partner.phone && (
                <div className="mt-4 border-t border-line pt-3">
                  <a
                    href={`tel:${partner.phone}`}
                    className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-forest hover:underline"
                  >
                    <PhoneCall size={12} /> {partner.phone}
                  </a>
                </div>
              )}
            </article>
          );
        })}
        {!loading && partners.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-line bg-white p-10 text-center">
            <HeartHandshake size={22} className="mx-auto text-ash" />
            <p className="mt-3 text-[13px] font-semibold text-ink">
              No matching partners found
            </p>
            <p className="mt-1 text-[10px] text-muted">
              Adjust your category, city, or verified filter.
            </p>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-lg border border-hairline bg-surface p-5 shadow-card md:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3">
              <div>
                <p className="text-eyebrow uppercase text-stone">Partner onboarding</p>
                <h2
                  id="partner-modal-title"
                  className="mt-1 font-display text-[22px] font-light text-ink"
                >
                  Become a MediBot partner
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close partner application"
                className="rounded-full p-1.5 text-stone hover:bg-canvas"
              >
                <X size={16} />
              </button>
            </div>

            {submittedPartner ? (
              <div className="py-5">
                <div className="flex items-start gap-3 rounded-md border border-hairline bg-sage-pale/30 p-4">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-forest" />
                  <div className="text-ui text-ink">
                    <p className="font-semibold">Application submitted</p>
                    <p className="mt-1 text-caption text-stone">
                      {submittedPartner.name} is listed in the directory and queued for admin verification.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="mt-4 w-full rounded-full bg-stone px-4 py-2.5 text-[12px] font-semibold text-on-stone"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitOnboarding} className="mt-4 space-y-3">
                <label className="block text-[10px] font-semibold text-stone">
                  Organization name
                  <input
                    required
                    maxLength={140}
                    value={formName}
                    onChange={(event) => setFormName(event.target.value)}
                    placeholder="e.g. City NABL Pathology"
                    className="mt-1 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-[10px] font-semibold text-stone">
                    Partner category
                    <select
                      value={formType}
                      onChange={(event) =>
                        setFormType(event.target.value as PartnerType)
                      }
                      className="mt-1 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                    >
                      <option value="lab">Diagnostic Lab</option>
                      <option value="pharmacy">Pharmacy</option>
                      <option value="service">Service Provider</option>
                    </select>
                  </label>
                  <label className="block text-[10px] font-semibold text-stone">
                    City
                    <select
                      value={formCity}
                      onChange={(event) => setFormCity(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                    >
                      {cities.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block text-[10px] font-semibold text-stone">
                  Address
                  <input
                    required
                    maxLength={240}
                    value={formAddress}
                    onChange={(event) => setFormAddress(event.target.value)}
                    placeholder="Street, area, landmark"
                    className="mt-1 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-[10px] font-semibold text-stone">
                    Phone
                    <input
                      required
                      type="tel"
                      maxLength={20}
                      value={formPhone}
                      onChange={(event) => setFormPhone(event.target.value)}
                      placeholder="+91 98..."
                      className="mt-1 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                    />
                  </label>
                  <label className="block text-[10px] font-semibold text-stone">
                    Price tier
                    <select
                      value={formPriceTier}
                      onChange={(event) => setFormPriceTier(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                    >
                      <option>Budget</option>
                      <option>Standard</option>
                      <option>Mid-range</option>
                      <option>Premium</option>
                    </select>
                  </label>
                </div>
                <label className="block text-[10px] font-semibold text-stone">
                  Key services <span className="font-normal text-ash">(comma-separated)</span>
                  <input
                    value={formServices}
                    onChange={(event) => setFormServices(event.target.value)}
                    placeholder="e.g. Blood Panel, Home Collection, ECG"
                    className="mt-1 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                  />
                </label>
                <label className="block text-[10px] font-semibold text-stone">
                  Notes <span className="font-normal text-ash">(optional)</span>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={formNotes}
                    onChange={(event) => setFormNotes(event.target.value)}
                    placeholder="Hours, accreditation, or turnaround details"
                    className="mt-1 w-full resize-y rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                  />
                </label>
                {submitError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[10px] text-red-700">
                    {submitError}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-full border border-hairline px-4 py-2 text-[11px] font-semibold text-stone"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-full bg-primary px-5 py-2 text-[11px] font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? "Submitting…" : "Submit application"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
