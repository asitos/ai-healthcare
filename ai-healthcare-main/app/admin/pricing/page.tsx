"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { readJson } from "@/lib/json";
import type { City, Hospital, HospitalCategory, RoomType, Treatment } from "@/lib/types";
import {
  Building2,
  CheckCircle2,
  Clock3,
  IndianRupee,
  KeyRound,
  LoaderCircle,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Stethoscope,
  Trash2,
} from "lucide-react";

type Facility = Hospital & { cityTier?: string };
type FacilitySettings = {
  name: string;
  city: string;
  category: HospitalCategory;
  address: string;
  phone: string;
  email: string;
  specialtiesText: string;
  roomTypes: RoomType[];
  availability: "Available" | "Limited";
  isVerified: boolean;
  services: string[];
};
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
type DoctorItem = {
  id: string;
  name: string;
  specialty: string;
  hospitalId: string;
  experience: number;
  consultationFee: number;
};

function headers(key: string) {
  return {
    "Content-Type": "application/json",
    ...(key ? { Authorization: `Bearer ${key}` } : {}),
  };
}

export default function AdminPricingPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [serviceOptions, setServiceOptions] = useState<string[]>([]);
  const [roomOptions, setRoomOptions] = useState<RoomType[]>([
    "General",
    "Semi-private",
    "Private",
  ]);
  const [categoryOptions, setCategoryOptions] = useState<HospitalCategory[]>([
    "Government",
    "Charitable",
    "Mid-tier Private",
    "Corporate",
  ]);
  const [settings, setSettings] = useState<Record<string, FacilitySettings>>({});
  const [entries, setEntries] = useState<PricingEntry[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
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
  const [showNewFacility, setShowNewFacility] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("Bhopal");
  const [newCategory, setNewCategory] = useState<HospitalCategory>("Mid-tier Private");
  const [newAddress, setNewAddress] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [creatingFacility, setCreatingFacility] = useState(false);
  const [docName, setDocName] = useState("");
  const [docSpecialty, setDocSpecialty] = useState("");
  const [docExperience, setDocExperience] = useState("");
  const [docFee, setDocFee] = useState("");
  const [savingDoctor, setSavingDoctor] = useState(false);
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
      fetch("/api/healthcare").then((response) =>
        readJson<{ cities: City[]; treatments: Treatment[] }>(
          response,
          "Treatments could not be loaded.",
        ),
      ),
      fetch("/api/admin/facilities").then((response) =>
        readJson<{
          serviceOptions: string[];
          roomOptions: RoomType[];
          categoryOptions: HospitalCategory[];
          facilities: Facility[];
        }>(response, "Facility settings could not be loaded."),
      ),
      fetch("/api/admin/pricing").then((response) =>
        readJson<{ entries: PricingEntry[] }>(
          response,
          "Pricing entries could not be loaded.",
        ),
      ),
    ])
      .then(([healthcare, facilityData, pricingData]) => {
        setCities(healthcare.cities);
        setTreatments(healthcare.treatments);
        setNewCity(healthcare.cities[0]?.name ?? "Bhopal");
        setDocSpecialty(healthcare.treatments[0]?.specialty ?? "General Surgery");
        setServiceOptions(facilityData.serviceOptions);
        setRoomOptions(facilityData.roomOptions);
        setCategoryOptions(facilityData.categoryOptions);
        setFacilities(facilityData.facilities);
        setSettings(
          Object.fromEntries(
            facilityData.facilities.map((facility) => [
              facility.id,
              {
                name: facility.name,
                city: facility.city,
                category: facility.category,
                address: facility.address,
                phone: facility.phone ?? "",
                email: facility.email ?? "",
                specialtiesText: facility.specialties.join(", "),
                roomTypes: facility.roomTypes ?? ["General", "Semi-private", "Private"],
                availability: facility.availability,
                isVerified: Boolean(facility.isVerified),
                services: facility.services,
              },
            ]),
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
    if (!hospitalId) {
      setDoctors([]);
      return;
    }
    fetch(`/api/admin/doctors?hospitalId=${encodeURIComponent(hospitalId)}`)
      .then((res) =>
        readJson<{ doctors: DoctorItem[] }>(res, "Doctors could not be loaded."),
      )
      .then((data) => setDoctors(data.doctors))
      .catch(() => {});
  }, [hospitalId]);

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
        throw new Error(
          "Enter both minimum and maximum INR values, or leave both blank to use the multiplier.",
        );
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
      setError(
        requestError instanceof Error ? requestError.message : "Pricing could not be saved.",
      );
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
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Pricing override could not be reset.",
      );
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
      const specialties = selectedSettings.specialtiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const response = await fetch("/api/admin/facilities", {
        method: "PATCH",
        headers: headers(adminKey),
        body: JSON.stringify({
          hospitalId,
          name: selectedSettings.name,
          city: selectedSettings.city,
          category: selectedSettings.category,
          address: selectedSettings.address,
          phone: selectedSettings.phone,
          email: selectedSettings.email,
          specialties,
          roomTypes: selectedSettings.roomTypes,
          availability: selectedSettings.availability,
          isVerified: selectedSettings.isVerified,
          services: selectedSettings.services,
        }),
      });
      const result = await readJson<{
        name: string;
        city: string;
        category: HospitalCategory;
        address: string;
        phone: string;
        email: string;
        specialties: string[];
        roomTypes: RoomType[];
        availability: Hospital["availability"];
        isVerified: boolean;
        services: string[];
      }>(response, "Facility details could not be saved.");
      setFacilities((current) =>
        current.map((facility) =>
          facility.id === hospitalId ? { ...facility, ...result } : facility,
        ),
      );
      setNotice("Facility profile, services, and availability saved.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Facility details could not be saved.",
      );
    } finally {
      setSavingServices(false);
    }
  }

  async function createFacility(event: FormEvent) {
    event.preventDefault();
    setCreatingFacility(true);
    setError("");
    setNotice("");
    try {
      const result = await readJson<{ facility: Facility }>(
        await fetch("/api/admin/facilities", {
          method: "POST",
          headers: headers(adminKey),
          body: JSON.stringify({
            name: newName.trim(),
            city: newCity,
            category: newCategory,
            address: newAddress.trim(),
            phone: newPhone.trim(),
            email: newEmail.trim(),
          }),
        }),
        "New facility could not be created.",
      );
      const created = result.facility;
      setFacilities((current) => [created, ...current]);
      setSettings((current) => ({
        ...current,
        [created.id]: {
          name: created.name,
          city: created.city,
          category: created.category,
          address: created.address,
          phone: created.phone ?? "",
          email: created.email ?? "",
          specialtiesText: created.specialties.join(", "),
          roomTypes: created.roomTypes ?? ["General", "Semi-private", "Private"],
          availability: created.availability,
          isVerified: Boolean(created.isVerified),
          services: created.services,
        },
      }));
      setHospitalId(created.id);
      setNewName("");
      setNewAddress("");
      setNewPhone("");
      setNewEmail("");
      setShowNewFacility(false);
      setNotice(`Added "${created.name}" to the directory.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "New facility could not be created.",
      );
    } finally {
      setCreatingFacility(false);
    }
  }

  async function addDoctor(event: FormEvent) {
    event.preventDefault();
    if (!hospitalId) return;
    setSavingDoctor(true);
    setError("");
    setNotice("");
    try {
      const result = await readJson<{ doctor: DoctorItem }>(
        await fetch("/api/admin/doctors", {
          method: "POST",
          headers: headers(adminKey),
          body: JSON.stringify({
            name: docName.trim(),
            specialty: docSpecialty.trim(),
            hospitalId,
            experience: Number(docExperience),
            consultationFee: Number(docFee),
          }),
        }),
        "Doctor could not be added.",
      );
      setDoctors((current) => [result.doctor, ...current]);
      setDocName("");
      setDocExperience("");
      setDocFee("");
      setNotice(`Added ${result.doctor.name} to facility roster.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Doctor could not be added.",
      );
    } finally {
      setSavingDoctor(false);
    }
  }

  async function removeDoctor(id: string) {
    setError("");
    setNotice("");
    try {
      await readJson(
        await fetch(`/api/admin/doctors?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: headers(adminKey),
        }),
        "Doctor could not be removed.",
      );
      setDoctors((current) => current.filter((d) => d.id !== id));
      setNotice("Doctor removed from facility roster.");
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Doctor could not be removed.",
      );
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

  function toggleRoom(room: RoomType) {
    if (!selectedSettings) return;
    setSettings((current) => ({
      ...current,
      [hospitalId]: {
        ...selectedSettings,
        roomTypes: selectedSettings.roomTypes.includes(room)
          ? selectedSettings.roomTypes.filter((item) => item !== room)
          : [...selectedSettings.roomTypes, room],
      },
    }));
  }

  return (
    <AppShell
      mode="admin"
      title="Keep your care information current."
      subtitle="Update indicative pricing, facility profile, contact details, room types, services, and doctors."
    >
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-[10px] text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-mint px-3 py-2 text-[10px] text-forest">
          <CheckCircle2 size={14} /> {notice}
        </p>
      )}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#e7e4d7] bg-[#fffdf7] p-4">
        <KeyRound size={16} className="text-[#9b7a3d]" />
        <div className="min-w-[220px] flex-1">
          <label htmlFor="admin-key" className="text-[10px] font-semibold text-ink">
            Administrator access key
          </label>
          <p className="mt-0.5 text-[9px] text-muted">
            Local development allows demo writes. Production requires ADMIN_API_KEY.
          </p>
        </div>
        <input
          id="admin-key"
          type="password"
          autoComplete="current-password"
          value={adminKey}
          onChange={(event) => updateAdminKey(event.target.value)}
          placeholder="Enter configured key"
          className="w-full max-w-[280px] rounded-lg border border-line bg-white px-3 py-2 text-[10px] text-ink outline-none focus:border-forest"
        />
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[11px] text-muted">
          <LoaderCircle size={15} className="animate-spin" /> Loading facility settings…
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-end gap-3">
            <label className="min-w-[260px] max-w-[460px] flex-1 text-[10px] font-semibold text-[#566760]">
              Facility
              <select
                value={hospitalId}
                onChange={(event) => setHospitalId(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest"
              >
                {facilities.map((facility) => (
                  <option key={facility.id} value={facility.id}>
                    {facility.name} · {facility.city}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => setShowNewFacility((open) => !open)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone px-4 py-2.5 text-[11px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
            >
              <Plus size={14} /> {showNewFacility ? "Close form" : "Add facility"}
            </button>
          </div>

          {showNewFacility && (
            <form
              onSubmit={createFacility}
              className="mb-5 rounded-2xl border border-line bg-white p-5 shadow-card"
            >
              <h2 className="text-[13px] font-semibold text-ink">Register a new hospital</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-[10px] font-semibold text-[#566760]">
                  Hospital name
                  <input
                    required
                    maxLength={140}
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="e.g. Lakeview Care Hospital"
                    className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                  />
                </label>
                <label className="text-[10px] font-semibold text-[#566760]">
                  City
                  <select
                    value={newCity}
                    onChange={(event) => setNewCity(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                  >
                    {cities.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[10px] font-semibold text-[#566760]">
                  Category
                  <select
                    value={newCategory}
                    onChange={(event) =>
                      setNewCategory(event.target.value as HospitalCategory)
                    }
                    className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[10px] font-semibold text-[#566760] sm:col-span-2 lg:col-span-1">
                  Address
                  <input
                    required
                    maxLength={240}
                    value={newAddress}
                    onChange={(event) => setNewAddress(event.target.value)}
                    placeholder="Street & locality"
                    className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                  />
                </label>
                <label className="text-[10px] font-semibold text-[#566760]">
                  Contact phone
                  <input
                    maxLength={30}
                    value={newPhone}
                    onChange={(event) => setNewPhone(event.target.value)}
                    placeholder="+91 755 ..."
                    className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                  />
                </label>
                <label className="text-[10px] font-semibold text-[#566760]">
                  Contact email
                  <input
                    type="email"
                    maxLength={120}
                    value={newEmail}
                    onChange={(event) => setNewEmail(event.target.value)}
                    placeholder="care@hospital.in"
                    className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={creatingFacility}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-[11px] font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50"
              >
                {creatingFacility ? <LoaderCircle size={13} className="animate-spin" /> : <Plus size={13} />}
                Create facility
              </button>
            </form>
          )}

          <div className="grid gap-5 xl:grid-cols-2">
            <form
              onSubmit={savePricing}
              className="rounded-[22px] border border-line bg-white p-5 shadow-card md:p-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest">
                  <IndianRupee size={17} />
                </span>
                <div>
                  <h2 className="text-[13px] font-semibold text-ink">
                    Indicative treatment pricing
                  </h2>
                  <p className="mt-0.5 text-[9px] text-muted">
                    Adjust this facility’s explicit INR range or estimate multiplier.
                  </p>
                </div>
              </div>
              <label className="mt-5 block text-[10px] font-semibold text-[#566760]">
                Treatment
                <select
                  value={treatmentId}
                  onChange={(event) => setTreatmentId(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-ink outline-none focus:border-forest"
                >
                  {treatments.map((treatment) => (
                    <option key={treatment.id} value={treatment.id}>
                      {treatment.name}
                    </option>
                  ))}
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
                <div className="flex items-center justify-between text-[10px] font-semibold text-ink">
                  <span>
                    Fallback pricing factor{" "}
                    {minOverride && maxOverride ? "(unused when explicit min/max set)" : ""}
                  </span>
                  <span>{multiplier.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.05"
                  value={multiplier}
                  onChange={(event) => setMultiplier(Number(event.target.value))}
                  className="mt-3 w-full accent-forest"
                />
                <div className="flex justify-between text-[8px] text-muted">
                  <span>0.50× · lower estimate</span>
                  <span>2.00× · higher estimate</span>
                </div>
              </div>
              <p className="mt-3 text-[9px] text-muted">
                {currentEntry
                  ? currentEntry.minOverride !== null && currentEntry.maxOverride !== null
                    ? `Explicit range ₹${currentEntry.minOverride.toLocaleString("en-IN")}–₹${currentEntry.maxOverride.toLocaleString("en-IN")} · saved ${new Date(currentEntry.updatedAt).toLocaleString("en-IN")}`
                    : `Multiplier ${currentEntry.multiplier.toFixed(2)}× · saved ${new Date(currentEntry.updatedAt).toLocaleString("en-IN")}`
                  : "No facility-specific adjustment saved for this treatment."}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={savingPrice || resettingPrice || !selectedFacility}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[11px] font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50"
                >
                  {savingPrice ? <LoaderCircle size={13} className="animate-spin" /> : <Save size={13} />}
                  Save pricing override
                </button>
                {currentEntry && (
                  <button
                    type="button"
                    onClick={() => void resetPricing()}
                    disabled={savingPrice || resettingPrice}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone px-4 py-2.5 text-[11px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone disabled:opacity-50"
                  >
                    {resettingPrice ? <LoaderCircle size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                    Reset
                  </button>
                )}
              </div>
            </form>

            <form
              onSubmit={saveServices}
              className="rounded-[22px] border border-line bg-white p-5 shadow-card md:p-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2fa] text-[#6479a5]">
                  <Building2 size={17} />
                </span>
                <div>
                  <h2 className="text-[13px] font-semibold text-ink">
                    Facility profile, services & rooms
                  </h2>
                  <p className="mt-0.5 text-[9px] text-muted">
                    Keep public contact info, specialties, rooms, and availability current.
                  </p>
                </div>
              </div>
              {selectedSettings && (
                <>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-[10px] font-semibold text-[#566760]">
                      Facility name
                      <input
                        required
                        maxLength={140}
                        value={selectedSettings.name}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            [hospitalId]: { ...selectedSettings, name: event.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                      />
                    </label>
                    <label className="text-[10px] font-semibold text-[#566760]">
                      Category
                      <select
                        value={selectedSettings.category}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            [hospitalId]: {
                              ...selectedSettings,
                              category: event.target.value as HospitalCategory,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                      >
                        {categoryOptions.map((cat) => (
                          <option key={cat}>{cat}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-[10px] font-semibold text-[#566760]">
                      Contact phone
                      <input
                        maxLength={30}
                        value={selectedSettings.phone}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            [hospitalId]: { ...selectedSettings, phone: event.target.value },
                          }))
                        }
                        placeholder="+91 755 ..."
                        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                      />
                    </label>
                    <label className="text-[10px] font-semibold text-[#566760]">
                      Contact email
                      <input
                        type="email"
                        maxLength={120}
                        value={selectedSettings.email}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            [hospitalId]: { ...selectedSettings, email: event.target.value },
                          }))
                        }
                        placeholder="desk@hospital.in"
                        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                      />
                    </label>
                    <label className="text-[10px] font-semibold text-[#566760] sm:col-span-2">
                      Address
                      <input
                        required
                        maxLength={240}
                        value={selectedSettings.address}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            [hospitalId]: { ...selectedSettings, address: event.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                      />
                    </label>
                    <label className="text-[10px] font-semibold text-[#566760] sm:col-span-2">
                      Specialties <span className="font-normal text-muted">(comma-separated)</span>
                      <input
                        value={selectedSettings.specialtiesText}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            [hospitalId]: {
                              ...selectedSettings,
                              specialtiesText: event.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                      />
                    </label>
                  </div>

                  <label className="mt-4 block text-[10px] font-semibold text-[#566760]">
                    Availability
                    <select
                      value={selectedSettings.availability}
                      onChange={(event) =>
                        setSettings((current) => ({
                          ...current,
                          [hospitalId]: {
                            ...selectedSettings,
                            availability: event.target.value as "Available" | "Limited",
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] font-medium text-ink outline-none focus:border-forest"
                    >
                      <option>Available</option>
                      <option>Limited</option>
                    </select>
                  </label>
                  <fieldset className="mt-4">
                    <legend className="text-[10px] font-semibold text-[#566760]">
                      Listed services
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {serviceOptions.map((service) => (
                        <label
                          key={service}
                          className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-[9px] text-[#566760]"
                        >
                          <input
                            type="checkbox"
                            checked={selectedSettings.services.includes(service)}
                            onChange={() => toggleService(service)}
                            className="accent-forest"
                          />{" "}
                          {service}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="mt-4">
                    <legend className="text-[10px] font-semibold text-[#566760]">
                      Room categories
                    </legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {roomOptions.map((room) => (
                        <label
                          key={room}
                          className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-[9px] text-[#566760]"
                        >
                          <input
                            type="checkbox"
                            checked={selectedSettings.roomTypes.includes(room)}
                            onChange={() => toggleRoom(room)}
                            className="accent-forest"
                          />{" "}
                          {room}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="mt-4 flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[10px] font-semibold text-[#566760]">
                    <input
                      type="checkbox"
                      checked={selectedSettings.isVerified}
                      onChange={(event) =>
                        setSettings((current) => ({
                          ...current,
                          [hospitalId]: {
                            ...selectedSettings,
                            isVerified: event.target.checked,
                          },
                        }))
                      }
                      className="accent-forest"
                    />
                    Mark as Verified provider (shows badge on Discovery & Compare)
                  </label>
                </>
              )}
              <button
                type="submit"
                disabled={savingServices || !selectedSettings}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-stone px-4 py-2.5 text-[11px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone disabled:opacity-50"
              >
                {savingServices ? <LoaderCircle size={13} className="animate-spin" /> : <Clock3 size={13} />}
                Save facility details
              </button>
            </form>
          </div>

          <section className="mt-5 rounded-[22px] border border-line bg-white p-5 shadow-card md:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest">
                <Stethoscope size={17} />
              </span>
              <div>
                <h2 className="text-[13px] font-semibold text-ink">
                  Doctors at {selectedFacility?.name ?? "selected facility"}
                </h2>
                <p className="mt-0.5 text-[9px] text-muted">
                  Updates appear immediately on Patient Discovery’s Doctors tab.
                </p>
              </div>
            </div>

            <form
              onSubmit={addDoctor}
              className="mt-4 grid gap-2.5 rounded-xl bg-canvas p-3.5 sm:grid-cols-[1.2fr_1fr_0.7fr_0.8fr_auto] sm:items-end"
            >
              <label className="text-[9px] font-semibold text-[#566760]">
                Doctor name
                <input
                  required
                  maxLength={120}
                  value={docName}
                  onChange={(event) => setDocName(event.target.value)}
                  placeholder="Dr. Meera Nair"
                  className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-forest"
                />
              </label>
              <label className="text-[9px] font-semibold text-[#566760]">
                Specialty
                <input
                  required
                  maxLength={80}
                  value={docSpecialty}
                  onChange={(event) => setDocSpecialty(event.target.value)}
                  placeholder="Endocrinology"
                  className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-forest"
                />
              </label>
              <label className="text-[9px] font-semibold text-[#566760]">
                Years exp.
                <input
                  required
                  type="number"
                  min="0"
                  max="70"
                  step="1"
                  value={docExperience}
                  onChange={(event) => setDocExperience(event.target.value)}
                  placeholder="10"
                  className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-forest"
                />
              </label>
              <label className="text-[9px] font-semibold text-[#566760]">
                Fee (INR)
                <input
                  required
                  type="number"
                  min="0"
                  max="50000"
                  step="1"
                  value={docFee}
                  onChange={(event) => setDocFee(event.target.value)}
                  placeholder="600"
                  className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-forest"
                />
              </label>
              <button
                type="submit"
                disabled={savingDoctor || !hospitalId}
                className="inline-flex items-center justify-center gap-1 rounded-full bg-stone px-4 py-2 text-[11px] font-semibold text-on-stone transition hover:opacity-90 disabled:opacity-50"
              >
                {savingDoctor ? <LoaderCircle size={13} className="animate-spin" /> : <Plus size={13} />}
                Add
              </button>
            </form>

            {doctors.length === 0 ? (
              <p className="mt-3 text-[10px] text-muted">
                No doctors listed for this facility yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-line border-t border-line">
                {doctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[11px]"
                  >
                    <div>
                      <span className="font-semibold text-ink">{doctor.name}</span>
                      <span className="ml-2 text-forest">{doctor.specialty}</span>
                      <span className="ml-2 text-muted">
                        · {doctor.experience} yrs · ₹{doctor.consultationFee.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeDoctor(doctor.id)}
                      aria-label={`Remove ${doctor.name}`}
                      className="rounded-lg border border-line p-1.5 text-stone hover:border-error hover:text-error"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#e2ece5] bg-[#f5f9f6] p-4">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-forest" />
            <p className="text-[9px] leading-relaxed text-[#607168]">
              This demonstration stores changes in a local SQLite database. Pricing inputs create indicative estimates only, not official hospital tariffs. Production use requires administrator authentication and a deployment-grade persistent database.
            </p>
          </div>
        </>
      )}
    </AppShell>
  );
}
