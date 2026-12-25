"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { EnquiryModal, type EnquiryTarget } from "@/components/enquiry-modal";
import { readJson } from "@/lib/json";
import type { CostEstimate } from "@/lib/healthcare";
import type { City, Hospital, HospitalCategory, Treatment } from "@/lib/types";
import {
  Building2,
  LocateFixed,
  LoaderCircle,
  Map,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
} from "lucide-react";

const FacilityMap = dynamic(() => import("@/components/facility-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-2xl bg-[#edf2ee] text-[12px] text-muted">
      Loading facility map…
    </div>
  ),
});

type Facility = Hospital & { cityTier: City["tier"] };
type PricedFacility = Facility & { estimate?: CostEstimate; distanceKm?: number };
type Doctor = {
  id: string;
  name: string;
  specialty: string;
  experience: number;
  consultationFee: number;
  hospitalName: string;
  city: string;
  category: string;
};
const categories: HospitalCategory[] = ["Government", "Charitable", "Mid-tier Private", "Corporate"];
const inr = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

function distanceBetween(a: [number, number], b: [number, number]) {
  const [lat1, lon1] = a.map((value) => (value * Math.PI) / 180);
  const [lat2, lon2] = b.map((value) => (value * Math.PI) / 180);
  const deltaLat = lat2 - lat1;
  const deltaLon = lon2 - lon1;
  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export default function DiscoveryPage() {
  const [cities, setCities] = useState<City[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [city, setCity] = useState("Bhopal");
  const [searchQuery, setSearchQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [category, setCategory] = useState("");
  const [service, setService] = useState("");
  const [treatmentId, setTreatmentId] = useState("");
  const [budget, setBudget] = useState(200000);
  const [facilities, setFacilities] = useState<PricedFacility[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapView, setMapView] = useState(false);
  const [directoryView, setDirectoryView] = useState<"facilities" | "doctors">("facilities");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enquiryTarget, setEnquiryTarget] = useState<EnquiryTarget | null>(null);
  const viewedFacilitiesRef = useRef(new Set<string>());

  function recordView(hospitalId: string) {
    if (viewedFacilitiesRef.current.has(hospitalId)) return;
    viewedFacilitiesRef.current.add(hospitalId);
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hospitalId, eventType: "view" }),
    }).catch(() => {});
  }

  useEffect(() => {
    fetch("/api/healthcare")
      .then((response) =>
        readJson<{ cities: City[]; treatments: Treatment[] }>(
          response,
          "Could not load the care directory.",
        ),
      )
      .then((data: { cities: City[]; treatments: Treatment[] }) => {
        setCities(data.cities);
        setTreatments(data.treatments);
        setTreatmentId(data.treatments[0]?.id ?? "");
      })
      .catch(() => setError("Could not load the care directory. Please refresh."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!city) return;
    let active = true;
    const query = new URLSearchParams({ city });
    if (specialty) query.set("specialty", specialty);
    if (category) query.set("category", category);
    if (treatmentId) query.set("treatmentId", treatmentId);
    setLoading(true);
    fetch(`/api/facilities?${query}`)
      .then((response) =>
        readJson<{ facilities: PricedFacility[] }>(
          response,
          "Facility directory could not be loaded.",
        ),
      )
      .then((data) => {
        if (active) setFacilities(data.facilities);
      })
      .catch((requestError: unknown) => {
        if (active)
          setError(requestError instanceof Error ? requestError.message : "Facility directory could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [city, specialty, category, treatmentId]);

  useEffect(() => {
    const query = new URLSearchParams({ city });
    if (specialty) query.set("specialty", specialty);
    if (category) query.set("category", category);
    fetch(`/api/doctors?${query}`)
      .then((response) =>
        readJson<{ doctors: Doctor[] }>(
          response,
          "Doctor directory could not be loaded.",
        ),
      )
      .then((data: { doctors: Doctor[] }) => setDoctors(data.doctors))
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Doctor directory could not be loaded.",
        ),
      );
  }, [city, specialty, category]);

  const cityData = cities.find((item) => item.name === city);
  const facilitiesWithDistance = useMemo(
    () =>
      facilities.map((facility) => ({
        ...facility,
        distanceKm: userLocation
          ? distanceBetween(userLocation, [facility.latitude, facility.longitude])
          : undefined,
      })),
    [facilities, userLocation],
  );
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleFacilities = facilitiesWithDistance
    .filter((facility) => !service || facility.services.includes(service))
    .filter((facility) => !facility.estimate || facility.estimate.min <= budget)
    .filter(
      (facility) =>
        !normalizedQuery ||
        facility.name.toLowerCase().includes(normalizedQuery) ||
        facility.address.toLowerCase().includes(normalizedQuery) ||
        facility.specialties.some((item) =>
          item.toLowerCase().includes(normalizedQuery),
        ),
    )
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  const visibleDoctors = doctors.filter(
    (doctor) =>
      !normalizedQuery ||
      doctor.name.toLowerCase().includes(normalizedQuery) ||
      doctor.specialty.toLowerCase().includes(normalizedQuery) ||
      doctor.hospitalName.toLowerCase().includes(normalizedQuery),
  );
  const services = [...new Set(facilities.flatMap((facility) => facility.services))].sort();

  function locateMe() {
    setError("");
    if (!navigator.geolocation) {
      setError("Location access is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setUserLocation([coords.latitude, coords.longitude]),
      () => setError("Location permission was not granted. You can still browse by city."),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  }

  return (
    <AppShell
      title="Find care that’s closer to home."
      subtitle="Explore nearby facilities, compare services, and see an indicative cost range for your treatment."
    >
      <div className="grid gap-5 xl:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="h-fit rounded-[22px] border border-line bg-white p-5 shadow-card">
          <div className="mb-5 flex items-center gap-2 text-[13px] font-semibold text-ink">
            <SlidersHorizontal size={16} className="text-forest" /> Refine your search
          </div>
          <div className="space-y-4">
            <label className="block text-[10px] font-semibold text-[#566760]">
              Search name, address, or doctor
              <div className="relative mt-1.5">
                <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ash" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="e.g. AIIMS, Kolar, Dr. Mehta"
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-8 pr-3 text-[11px] font-medium text-ink outline-none focus:border-forest"
                />
              </div>
            </label>
            <label className="block text-[10px] font-semibold text-[#566760]">
              City
              <select value={city} onChange={(event) => setCity(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
                {cities.map((item) => <option key={item.name} value={item.name}>{item.name} · {item.tier}</option>)}
              </select>
            </label>
            <label className="block text-[10px] font-semibold text-[#566760]">
              Specialty
              <select value={specialty} onChange={(event) => setSpecialty(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
                <option value="">All specialties</option>
                {[...new Set(treatments.map((treatment) => treatment.specialty))].sort().map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="block text-[10px] font-semibold text-[#566760]">
              Facility category
              <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
                <option value="">All categories</option>
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="block text-[10px] font-semibold text-[#566760]">
              Estimate for
              <select value={treatmentId} onChange={(event) => setTreatmentId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
                {treatments.map((treatment) => <option key={treatment.id} value={treatment.id}>{treatment.name}</option>)}
              </select>
            </label>
            <label className="block text-[10px] font-semibold text-[#566760]">
              Max indicative cost <span className="font-normal text-muted">{inr(budget)}</span>
              <input
                type="range"
                min={10000}
                max={500000}
                step={5000}
                value={budget}
                onChange={(event) => setBudget(Number(event.target.value))}
                className="mt-3 w-full accent-forest"
              />
              <span className="mt-1 flex justify-between text-[9px] font-normal text-muted"><span>₹10k</span><span>₹5L</span></span>
            </label>
            <label className="block text-[10px] font-semibold text-[#566760]">
              Service
              <select value={service} onChange={(event) => setService(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest">
                <option value="">Any service</option>
                {services.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <button onClick={locateMe} className="flex w-full items-center justify-center gap-2 rounded-full border border-stone px-4 py-2.5 text-[11px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone">
              <LocateFixed size={14} /> {userLocation ? "Refresh my location" : "Use my location"}
            </button>
            {userLocation && <p className="text-[9px] leading-relaxed text-muted">Approximate distance from your device; location stays in this browser session.</p>}
            <Link href="/patient/partners" className="block rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-[10px] font-semibold text-forest hover:border-forest">
              Labs, pharmacies & home care →
            </Link>
          </div>
        </aside>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[14px] font-semibold text-ink">{city || "Nearby"} {directoryView === "doctors" ? "doctors" : "facilities"}</h2>
              <span className="rounded-full bg-mint px-2.5 py-1 text-[9px] font-semibold text-forest">
                {directoryView === "doctors" ? visibleDoctors.length : visibleFacilities.length} results
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-[10px] text-muted sm:inline">Indicative treatment cost</span>
              <button onClick={() => { setDirectoryView("facilities"); setMapView(false); }} className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold transition ${directoryView === "facilities" && !mapView ? "bg-stone text-on-stone" : "border border-hairline bg-surface text-stone hover:border-silver"}`}><Building2 size={13} /> Facilities</button>
              <button onClick={() => { setDirectoryView("doctors"); setMapView(false); }} className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold transition ${directoryView === "doctors" ? "bg-stone text-on-stone" : "border border-hairline bg-surface text-stone hover:border-silver"}`}><Search size={13} /> Doctors</button>
              <button onClick={() => { setDirectoryView("facilities"); setMapView(true); }} className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold transition ${mapView ? "bg-stone text-on-stone" : "border border-hairline bg-surface text-stone hover:border-silver"}`}><Map size={13} /> Map</button>
            </div>
          </div>
          {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-[10px] text-red-700">{error}</p>}
          {loading && (
            <div className="mb-3 flex items-center gap-2 text-[11px] text-muted">
              <LoaderCircle size={14} className="animate-spin" /> Finding available facilities…
            </div>
          )}
          {mapView && cityData && (
            <div className="mb-4 overflow-hidden rounded-2xl border border-line bg-white p-1 shadow-card">
              <FacilityMap
                facilities={visibleFacilities}
                center={[cityData.latitude, cityData.longitude]}
                userLocation={userLocation}
              />
            </div>
          )}
          {directoryView === "facilities" ? (
          <div className="grid gap-3 md:grid-cols-2">
            {visibleFacilities.map((facility) => (
              <article
                key={facility.id}
                onClick={() => recordView(facility.id)}
                className="rounded-2xl border border-line bg-white p-4 shadow-card transition hover:border-[#c5dace]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f5f2] text-forest"><Building2 size={17} /></span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-[12px] font-semibold leading-snug text-ink">{facility.name}</h3>
                        {facility.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[8px] font-semibold text-forest">
                            <ShieldCheck size={10} /> Verified
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-[9px] text-muted"><MapPin size={11} /> {facility.city} · {facility.category}</p>
                      {facility.phone && <p className="mt-0.5 text-[9px] text-stone">Tel: {facility.phone}</p>}
                    </div>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#fff7e8] px-2 py-1 text-[9px] font-semibold text-[#a57537]"><Star size={11} fill="currentColor" /> {facility.rating.toFixed(1)}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {facility.specialties.slice(0, 3).map((item) => <span key={item} className="rounded-full bg-[#f4f6f5] px-2 py-1 text-[9px] text-[#62736c]">{item}</span>)}
                  {facility.services.includes("Emergency") && <span className="rounded-full bg-[#fff2ef] px-2 py-1 text-[9px] text-[#b05d4f]">Emergency</span>}
                </div>
                <div className="mt-4 flex items-end justify-between gap-2 border-t border-line pt-3">
                  <div>
                    <p className="text-[9px] text-muted">Indicative range · {treatments.find((treatment) => treatment.id === treatmentId)?.name}</p>
                    {facility.estimate ? <p className="mt-1 text-[12px] font-semibold text-forest">{inr(facility.estimate.min)} – {inr(facility.estimate.max)}</p> : <p className="mt-1 text-[10px] text-muted">Estimate unavailable</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    {facility.distanceKm !== undefined && <span className="flex items-center gap-1 text-[9px] font-medium text-muted"><Navigation size={11} /> {facility.distanceKm.toFixed(1)} km</span>}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        recordView(facility.id);
                        setEnquiryTarget({ id: facility.id, name: facility.name, city: facility.city });
                      }}
                      className="rounded-full border border-stone px-3 py-1 text-[10px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
                    >
                      Request callback
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {!loading && visibleFacilities.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-[#d4dfd8] bg-white p-8 text-center">
                <p className="text-[12px] font-semibold text-ink">No matching facilities found</p>
                <p className="mt-1 text-[10px] text-muted">Try another city or adjust your filters.</p>
              </div>
            )}
          </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {visibleDoctors.map((doctor) => (
                <article key={doctor.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eaf0fb] text-[12px] font-bold text-[#5b78aa]">
                      {doctor.name.replace("Dr. ", "").split(" ").slice(0, 2).map((part) => part[0]).join("")}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[12px] font-semibold text-ink">{doctor.name}</h3>
                      <p className="mt-1 text-[10px] font-medium text-forest">{doctor.specialty}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[10px]">
                    <div>
                      <p className="font-medium text-[#52645d]">{doctor.hospitalName}</p>
                      <p className="mt-1 text-muted">{doctor.experience} years’ experience · {doctor.city}</p>
                    </div>
                    <span className="font-semibold text-ink">₹{doctor.consultationFee.toLocaleString("en-IN")}</span>
                  </div>
                </article>
              ))}
              {visibleDoctors.length === 0 && !loading && (
                <div className="col-span-full rounded-2xl border border-dashed border-[#d4dfd8] bg-white p-8 text-center">
                  <p className="text-[12px] font-semibold text-ink">No matching doctors found</p>
                  <p className="mt-1 text-[10px] text-muted">Try another specialty, search term, or city.</p>
                </div>
              )}
            </div>
          )}
          <p className="mt-4 text-[9px] leading-relaxed text-muted">Facility listings and pricing are synthetic demo data. Call the provider to confirm services, availability, and current costs. Map tiles © OpenStreetMap contributors.</p>
        </section>
      </div>
      {enquiryTarget && (
        <EnquiryModal
          facility={enquiryTarget}
          treatments={treatments}
          defaultTreatmentId={treatmentId}
          onClose={() => setEnquiryTarget(null)}
        />
      )}
    </AppShell>
  );
}
