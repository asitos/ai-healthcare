"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { readJson } from "@/lib/json";
import type { Hospital, Treatment } from "@/lib/types";
import {
  Building2,
  CheckCircle2,
  Clock3,
  IndianRupee,
  KeyRound,
  LoaderCircle,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";

type Facility = Hospital & { cityTier: string };
type ServiceSettings = { availability: string; services: string[] };
type PricingEntry = {
  hospitalId: string;
  hospitalName?: string;
  treatmentId: string;
  treatmentName?: string;
  multiplier: number;
  minOverride: number | null;
  maxOverride: number | null;
  updatedAt: string;
};

function headers(key: string) {
  return {
    "Content-Type": "application/json",
    ...(key ? { Authorization: `Bearer ${key}` } : {}),
  };
}

export default function AdminPricingPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [serviceOptions, setServiceOptions] = useState<string[]>([]);
  const [settings, setSettings] = useState<Record<string, ServiceSettings>>({});
  const [entries, setEntries] = useState<PricingEntry[]>([]);
  const [hospitalId, setHospitalId] = useState("");
  const [treatmentId, setTreatmentId] = useState("");
  const [multiplier, setMultiplier] = useState(1);
  const [minOverride, setMinOverride] = useState("");
  const [maxOverride, setMaxOverride] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingPrice, setSavingPrice] = useState(false);
  const [resettingPrice, setResettingPrice] = useState(false);
  const [savingServices, setSavingServices] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedFacility = facilities.find((item) => item.id === hospitalId);
  const selectedSettings = settings[hospitalId];
  const currentEntry = useMemo(
    () => entries.find((item) => item.hospitalId === hospitalId && item.treatmentId === treatmentId),
    [entries, hospitalId, treatmentId],
  );

  useEffect(() => {
    const storedKey = window.sessionStorage.getItem("aarogyapath-admin-key") ?? "";
    setAdminKey(storedKey);
    Promise.all([
      fetch("/api/facilities").then((response) =>
        readJson<{ facilities: Facility[] }>(response, "Facilities could not be loaded."),
      ),
      fetch("/api/healthcare").then((response) =>
        readJson<{ treatments: Treatment[] }>(response, "Treatments could not be loaded."),
      ),
      fetch("/api/admin/facilities").then((response) =>
        readJson<{
          serviceOptions: string[];
          facilities: Array<{ id: string; availability: string; services: string[] }>;
        }>(response, "Facility settings could not be loaded."),
      ),
      fetch("/api/admin/pricing").then((response) =>
        readJson<{ entries: PricingEntry[] }>(response, "Pricing entries could not be loaded."),
      ),
    ])
      .then(([facilityData, healthcare, serviceData, pricingData]) => {
        setFacilities(facilityData.facilities);
        setTreatments(healthcare.treatments);
        setServiceOptions(serviceData.serviceOptions);
        setSettings(
          Object.fromEntries(
            serviceData.facilities.map(
              (facility: { id: string; availability: string; services: string[] }) => [
                facility.id,
                { availability: facility.availability, services: facility.services },
              ],
            ),
          ),
        );
        setEntries(pricingData.entries);
        setHospitalId(facilityData.facilities[0]?.id ?? "");
        setTreatmentId(healthcare.treatments[0]?.id ?? "");
      })
      .catch(() => setError("Administrator data could not be loaded. Please refresh."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!currentEntry) {
      setMultiplier(1);
      setMinOverride("");
      setMaxOverride("");
      return;
    }
    setMultiplier(currentEntry.multiplier ?? 1);
    setMinOverride(
      currentEntry.minOverride !== null ? String(currentEntry.minOverride) : "",
    );
    setMaxOverride(
      currentEntry.maxOverride !== null ? String(currentEntry.maxOverride) : "",
    );
  }, [currentEntry]);

  function updateAdminKey(value: string) {
    setAdminKey(value);
    if (value) window.sessionStorage.setItem("aarogyapath-admin-key", value);
    else window.sessionStorage.removeItem("aarogyapath-admin-key");
  }

  async function savePricing(event: FormEvent) {
    event.preventDefault();
    setSavingPrice(true);
    setError("");
    setNotice("");
    try {
      const hasMin = minOverride.trim() !== "";
      const hasMax = maxOverride.trim() !== "";
      if (hasMin !== hasMax) {
        throw new Error("Enter both minimum and maximum INR values, or leave both blank to use the multiplier.");
      }
      const response = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: headers(adminKey),
        body: JSON.stringify({
          hospitalId,
          treatmentId,
          multiplier,
          ...(hasMin && hasMax
            ? {
                minOverride: Number(minOverride),
                maxOverride: Number(maxOverride),
              }
            : {}),
        }),
      });
      await readJson(response, "Pricing could not be saved.");
      const refreshed = await readJson<{ entries: PricingEntry[] }>(
        await fetch("/api/admin/pricing"),
        "Pricing entries could not be refreshed.",
      );
      setEntries(refreshed.entries);
      setNotice(
        hasMin && hasMax
          ? "Explicit INR pricing range saved."
          : "Indicative pricing multiplier saved.",
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Pricing could not be saved.");
    } finally {
      setSavingPrice(false);
    }
  }

  async function resetPricing() {
    if (!hospitalId || !treatmentId) return;
    setResettingPrice(true);
    setError("");
    setNotice("");
    try {
      await readJson(
        await fetch(
          `/api/admin/pricing?${new URLSearchParams({ hospitalId, treatmentId })}`,
          {
            method: "DELETE",
            headers: headers(adminKey),
          },
        ),
        "Pricing override could not be reset.",
      );
      const refreshed = await readJson<{ entries: PricingEntry[] }>(
        await fetch("/api/admin/pricing"),
        "Pricing entries could not be refreshed.",
      );
      setEntries(refreshed.entries);
      setMultiplier(1);
      setMinOverride("");
      setMaxOverride("");
      setNotice("Pricing override reset to dataset defaults.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Pricing override could not be reset.");
    } finally {
      setResettingPrice(false);
    }
  }

  async function saveServices(event: FormEvent) {
    event.preventDefault();
    if (!selectedSettings) return;
    setSavingServices(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/facilities", {
        method: "PATCH",
        headers: headers(adminKey),
        body: JSON.stringify({
          hospitalId,
          availability: selectedSettings.availability,
          services: selectedSettings.services,
        }),
      });
      const result = await readJson<{
        availability: Hospital["availability"];
        services: string[];
      }>(
        response,
        "Facility details could not be saved.",
      );
      setFacilities((current) =>
        current.map((facility) =>
          facility.id === hospitalId
            ? { ...facility, availability: result.availability, services: result.services }
            : facility,
        ),
      );
      setNotice("Facility services and availability saved.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Facility details could not be saved.");
    } finally {
      setSavingServices(false);
    }
  }

  function toggleService(service: string) {
    if (!selectedSettings) return;
    setSettings((current) => ({
      ...current,
      [hospitalId]: {
        ...selectedSettings,
        services: selectedSettings.services.includes(service)
          ? selectedSettings.services.filter((item) => item !== service)
          : [...selectedSettings.services, service],
      },
    }));
  }

  return (
    <AppShell
      mode="admin"
      title="Keep your care information current."
      subtitle="Update indicative pricing, services, and availability for your facility."
    >
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-[10px] text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-mint px-3 py-2 text-[10px] text-forest"><CheckCircle2 size={14} /> {notice}</p>}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#e7e4d7] bg-[#fffdf7] p-4">
        <KeyRound size={16} className="text-[#9b7a3d]" />
        <div className="min-w-[220px] flex-1">
          <label htmlFor="admin-key" className="text-[10px] font-semibold text-ink">Administrator access key</label>
          <p className="mt-0.5 text-[9px] text-muted">Local development allows demo writes. Production requires ADMIN_API_KEY.</p>
        </div>
        <input id="admin-key" type="password" autoComplete="current-password" value={adminKey} onChange={(event) => updateAdminKey(event.target.value)} placeholder="Enter configured key" className="w-full max-w-[280px] rounded-lg border border-line bg-white px-3 py-2 text-[10px] text-ink outline-none focus:border-forest" />
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[11px] text-muted"><LoaderCircle size={15} className="animate-spin" /> Loading facility settings…</div>
      ) : (
        <>
          <label className="mb-5 block max-w-[460px] text-[10px] font-semibold text-[#566760]">
            Facility
            <select value={hospitalId} onChange={(event) => setHospitalId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
              {facilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name} · {facility.city}</option>)}
            </select>
          </label>

          <div className="grid gap-5 xl:grid-cols-2">
            <form onSubmit={savePricing} className="rounded-[22px] border border-line bg-white p-5 shadow-card md:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest"><IndianRupee size={17} /></span>
                <div><h2 className="text-[13px] font-semibold text-ink">Indicative treatment pricing</h2><p className="mt-0.5 text-[9px] text-muted">Adjust this facility’s synthetic estimate multiplier.</p></div>
              </div>
              <label className="mt-5 block text-[10px] font-semibold text-[#566760]">
                Treatment
                <select value={treatmentId} onChange={(event) => setTreatmentId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
                  {treatments.map((treatment) => <option key={treatment.id} value={treatment.id}>{treatment.name}</option>)}
                </select>
              </label>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-[10px] font-semibold text-[#566760]">
                  Explicit min (INR) <span className="font-normal text-muted">(optional)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={minOverride}
                    onChange={(event) => setMinOverride(event.target.value)}
                    placeholder="e.g. 2500"
                    className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] font-medium text-ink outline-none focus:border-forest"
                  />
                </label>
                <label className="block text-[10px] font-semibold text-[#566760]">
                  Explicit max (INR) <span className="font-normal text-muted">(optional)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={maxOverride}
                    onChange={(event) => setMaxOverride(event.target.value)}
                    placeholder="e.g. 4500"
                    className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] font-medium text-ink outline-none focus:border-forest"
                  />
                </label>
              </div>
              <div className="mt-4 rounded-xl bg-[#f7f9f7] p-4">
                <div className="flex items-center justify-between text-[10px] font-semibold text-ink"><span>Fallback pricing factor {minOverride && maxOverride ? "(unused when explicit min/max set)" : ""}</span><span>{multiplier.toFixed(2)}×</span></div>
                <input type="range" min="0.5" max="2" step="0.05" value={multiplier} onChange={(event) => setMultiplier(Number(event.target.value))} className="mt-3 w-full accent-forest" />
                <div className="flex justify-between text-[8px] text-muted"><span>0.50× · lower estimate</span><span>2.00× · higher estimate</span></div>
              </div>
              <p className="mt-3 text-[9px] text-muted">
                {currentEntry
                  ? currentEntry.minOverride !== null && currentEntry.maxOverride !== null
                    ? `Explicit range ₹${currentEntry.minOverride.toLocaleString("en-IN")}–₹${currentEntry.maxOverride.toLocaleString("en-IN")} · saved ${new Date(currentEntry.updatedAt).toLocaleString("en-IN")}`
                    : `Multiplier ${currentEntry.multiplier.toFixed(2)}× · saved ${new Date(currentEntry.updatedAt).toLocaleString("en-IN")}`
                  : "No facility-specific adjustment saved for this treatment."}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="submit" disabled={savingPrice || resettingPrice || !selectedFacility} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[11px] font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50">
                  {savingPrice ? <LoaderCircle size={13} className="animate-spin" /> : <Save size={13} />} Save pricing override
                </button>
                {currentEntry && (
                  <button
                    type="button"
                    onClick={() => void resetPricing()}
                    disabled={savingPrice || resettingPrice}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone px-4 py-2.5 text-[11px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone disabled:opacity-50"
                  >
                    {resettingPrice ? <LoaderCircle size={13} className="animate-spin" /> : <RotateCcw size={13} />} Reset
                  </button>
                )}
              </div>
            </form>

            <form onSubmit={saveServices} className="rounded-[22px] border border-line bg-white p-5 shadow-card md:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2fa] text-[#6479a5]"><Building2 size={17} /></span>
                <div><h2 className="text-[13px] font-semibold text-ink">Services and availability</h2><p className="mt-0.5 text-[9px] text-muted">Keep the public directory listing up to date.</p></div>
              </div>
              {selectedSettings && (
                <>
                  <label className="mt-5 block text-[10px] font-semibold text-[#566760]">
                    Availability
                    <select value={selectedSettings.availability} onChange={(event) => setSettings((current) => ({ ...current, [hospitalId]: { ...selectedSettings, availability: event.target.value } }))} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
                      <option>Available</option><option>Limited</option>
                    </select>
                  </label>
                  <fieldset className="mt-4">
                    <legend className="text-[10px] font-semibold text-[#566760]">Listed services</legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {serviceOptions.map((service) => (
                        <label key={service} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-[9px] text-[#566760]">
                          <input type="checkbox" checked={selectedSettings.services.includes(service)} onChange={() => toggleService(service)} className="accent-forest" /> {service}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
              <button type="submit" disabled={savingServices || !selectedSettings} className="mt-4 inline-flex items-center gap-2 rounded-full border border-stone px-4 py-2.5 text-[11px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone disabled:opacity-50">
                {savingServices ? <LoaderCircle size={13} className="animate-spin" /> : <Clock3 size={13} />} Save facility details
              </button>
            </form>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#e2ece5] bg-[#f5f9f6] p-4">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-forest" />
            <p className="text-[9px] leading-relaxed text-[#607168]">This demonstration stores changes in a local SQLite database. Pricing inputs create indicative estimates only, not official hospital tariffs. Production use requires administrator authentication and a deployment-grade persistent database.</p>
          </div>
        </>
      )}
    </AppShell>
  );
}
