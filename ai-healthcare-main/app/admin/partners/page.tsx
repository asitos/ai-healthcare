"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { readJson } from "@/lib/json";
import type { City, Partner, PartnerType } from "@/lib/types";
import {
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";

function authHeaders(key: string) {
  return {
    "Content-Type": "application/json",
    ...(key ? { Authorization: `Bearer ${key}` } : {}),
  };
}

export default function AdminPartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [typeFilter, setTypeFilter] = useState<"" | PartnerType>("");
  const [cityFilter, setCityFilter] = useState("");
  const [query, setQuery] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<PartnerType>("lab");
  const [newCity, setNewCity] = useState("Bhopal");
  const [newAddress, setNewAddress] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newServices, setNewServices] = useState("");
  const [newPriceTier, setNewPriceTier] = useState("Standard");
  const [newNotes, setNewNotes] = useState("");
  const [newVerified, setNewVerified] = useState(true);

  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPriceTier, setEditPriceTier] = useState("Standard");
  const [editServices, setEditServices] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPartners = useCallback(
    async (key: string) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (typeFilter) params.set("type", typeFilter);
        if (cityFilter) params.set("city", cityFilter);
        if (query.trim()) params.set("q", query.trim());
        const data = await readJson<{ partners: Partner[] }>(
          await fetch(`/api/admin/partners?${params}`, {
            headers: authHeaders(key),
          }),
          "Partners could not be loaded.",
        );
        setPartners(data.partners);
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Partners could not be loaded.",
        );
      } finally {
        setLoading(false);
      }
    },
    [typeFilter, cityFilter, query],
  );

  useEffect(() => {
    const storedKey =
      window.sessionStorage.getItem("aarogyapath-admin-key") ?? "";
    setAdminKey(storedKey);
    fetch("/api/healthcare")
      .then((res) =>
        readJson<{ cities: City[] }>(res, "Cities could not be loaded."),
      )
      .then((data) => {
        setCities(data.cities);
        if (data.cities[0]) setNewCity(data.cities[0].name);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    void loadPartners(adminKey);
  }, [adminKey, loadPartners]);

  function updateAdminKey(value: string) {
    setAdminKey(value);
    if (value) window.sessionStorage.setItem("aarogyapath-admin-key", value);
    else window.sessionStorage.removeItem("aarogyapath-admin-key");
  }

  async function togglePartnerFlag(
    partner: Partner,
    field: "isVerified" | "isActive",
  ) {
    setBusyId(partner.id);
    setError("");
    setNotice("");
    try {
      const nextVal = !partner[field];
      const result = await readJson<{ partner: Partner }>(
        await fetch("/api/admin/partners", {
          method: "PATCH",
          headers: authHeaders(adminKey),
          body: JSON.stringify({ id: partner.id, [field]: nextVal }),
        }),
        "Partner status could not be updated.",
      );
      setPartners((current) =>
        current.map((p) => (p.id === partner.id ? result.partner : p)),
      );
      setNotice(
        `${partner.name} ${field === "isVerified" ? (nextVal ? "verified" : "unverified") : nextVal ? "activated" : "deactivated"}.`,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Partner status could not be updated.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function addPartner(event: FormEvent) {
    event.preventDefault();
    setBusyId("create");
    setError("");
    setNotice("");
    try {
      const result = await readJson<{ partner: Partner }>(
        await fetch("/api/admin/partners", {
          method: "POST",
          headers: authHeaders(adminKey),
          body: JSON.stringify({
            name: newName.trim(),
            type: newType,
            city: newCity,
            address: newAddress.trim(),
            phone: newPhone.trim(),
            services: newServices
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            priceTier: newPriceTier,
            notes: newNotes.trim(),
            isVerified: newVerified,
            isActive: true,
          }),
        }),
        "Partner could not be added.",
      );
      setPartners((current) => [result.partner, ...current]);
      setNewName("");
      setNewAddress("");
      setNewPhone("");
      setNewServices("");
      setNewNotes("");
      setShowAdd(false);
      setNotice(`Added partner "${result.partner.name}".`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Partner could not be added.",
      );
    } finally {
      setBusyId("");
    }
  }

  function startEdit(partner: Partner) {
    setEditingId((current) => {
      if (current === partner.id) return "";
      setEditName(partner.name);
      setEditAddress(partner.address);
      setEditPhone(partner.phone);
      setEditPriceTier(partner.priceTier);
      setEditServices(partner.services.join(", "));
      setEditNotes(partner.notes);
      return partner.id;
    });
  }

  async function saveEdit(event: FormEvent, id: string) {
    event.preventDefault();
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const result = await readJson<{ partner: Partner }>(
        await fetch("/api/admin/partners", {
          method: "PATCH",
          headers: authHeaders(adminKey),
          body: JSON.stringify({
            id,
            name: editName.trim(),
            address: editAddress.trim(),
            phone: editPhone.trim(),
            priceTier: editPriceTier,
            services: editServices
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            notes: editNotes.trim(),
          }),
        }),
        "Partner could not be updated.",
      );
      setPartners((current) =>
        current.map((p) => (p.id === id ? result.partner : p)),
      );
      setEditingId("");
      setNotice(`Updated "${result.partner.name}".`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Partner could not be updated.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function deletePartner(partner: Partner) {
    setBusyId(partner.id);
    setError("");
    setNotice("");
    try {
      await readJson(
        await fetch(`/api/admin/partners?id=${encodeURIComponent(partner.id)}`, {
          method: "DELETE",
          headers: authHeaders(adminKey),
        }),
        "Partner could not be deleted.",
      );
      setPartners((current) => current.filter((p) => p.id !== partner.id));
      setNotice(`Removed "${partner.name}".`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Partner could not be deleted.",
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <AppShell
      mode="admin"
      title="Manage verified partner listings."
      subtitle="Approve diagnostic labs, pharmacies, and service partners visible in Patient Discovery."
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
          <label htmlFor="admin-partners-key" className="text-[10px] font-semibold text-ink">
            Administrator access key
          </label>
          <p className="mt-0.5 text-[9px] text-muted">
            Local development allows demo writes. Production requires ADMIN_API_KEY.
          </p>
        </div>
        <input
          id="admin-partners-key"
          type="password"
          autoComplete="current-password"
          value={adminKey}
          onChange={(event) => updateAdminKey(event.target.value)}
          placeholder="Enter configured key"
          className="w-full max-w-[280px] rounded-lg border border-line bg-white px-3 py-2 text-[10px] text-ink outline-none focus:border-forest"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
        <label className="min-w-[180px] flex-1 text-[10px] font-semibold text-stone">
          Search
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name or service"
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
          />
        </label>
        <label className="min-w-[150px] text-[10px] font-semibold text-stone">
          Type
          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as "" | PartnerType)}
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
          >
            <option value="">All types</option>
            <option value="lab">Diagnostic Labs</option>
            <option value="pharmacy">Pharmacies</option>
            <option value="service">Service Providers</option>
          </select>
        </label>
        <label className="min-w-[150px] text-[10px] font-semibold text-stone">
          City
          <select
            value={cityFilter}
            onChange={(event) => setCityFilter(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
          >
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setShowAdd((open) => !open)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[11px] font-semibold text-on-primary transition hover:opacity-90"
        >
          <Plus size={14} /> {showAdd ? "Close" : "Add partner"}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={addPartner}
          className="mb-5 rounded-2xl border border-line bg-white p-5 shadow-card"
        >
          <h2 className="text-[13px] font-semibold text-ink">Add partner listing</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[10px] font-semibold text-stone">
              Name
              <input
                required
                maxLength={140}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
              />
            </label>
            <label className="text-[10px] font-semibold text-stone">
              Type
              <select
                value={newType}
                onChange={(event) => setNewType(event.target.value as PartnerType)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
              >
                <option value="lab">Diagnostic Lab</option>
                <option value="pharmacy">Pharmacy</option>
                <option value="service">Service Provider</option>
              </select>
            </label>
            <label className="text-[10px] font-semibold text-stone">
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
            <label className="text-[10px] font-semibold text-stone">
              Address
              <input
                required
                maxLength={240}
                value={newAddress}
                onChange={(event) => setNewAddress(event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
              />
            </label>
            <label className="text-[10px] font-semibold text-stone">
              Phone
              <input
                maxLength={30}
                value={newPhone}
                onChange={(event) => setNewPhone(event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
              />
            </label>
            <label className="text-[10px] font-semibold text-stone">
              Price tier
              <select
                value={newPriceTier}
                onChange={(event) => setNewPriceTier(event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
              >
                <option>Budget</option>
                <option>Standard</option>
                <option>Mid-range</option>
                <option>Premium</option>
              </select>
            </label>
            <label className="text-[10px] font-semibold text-stone sm:col-span-2">
              Services <span className="font-normal text-ash">(comma-separated)</span>
              <input
                value={newServices}
                onChange={(event) => setNewServices(event.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
              />
            </label>
            <label className="flex items-center gap-2 pt-4 text-[11px] font-semibold text-stone">
              <input
                type="checkbox"
                checked={newVerified}
                onChange={(event) => setNewVerified(event.target.checked)}
                className="accent-forest"
              />
              Mark as Verified immediately
            </label>
          </div>
          <label className="mt-3 block text-[10px] font-semibold text-stone">
            Notes
            <input
              maxLength={500}
              value={newNotes}
              onChange={(event) => setNewNotes(event.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
            />
          </label>
          <button
            type="submit"
            disabled={busyId === "create"}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-[11px] font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50"
          >
            {busyId === "create" ? <LoaderCircle size={13} className="animate-spin" /> : <Plus size={13} />}
            Save partner
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[11px] text-muted">
          <LoaderCircle size={15} className="animate-spin" /> Loading partner listings…
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-[11px]">
              <thead>
                <tr className="bg-canvas text-[9px] uppercase tracking-wider text-muted">
                  <th className="px-4 py-3 font-semibold">Partner</th>
                  <th className="px-3 py-3 font-semibold">Type & Tier</th>
                  <th className="px-3 py-3 font-semibold">Verified</th>
                  <th className="px-3 py-3 font-semibold">Active</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {partners.map((partner) => (
                  <tr key={partner.id} className="border-t border-line align-top">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">{partner.name}</p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        {partner.city} · {partner.address}
                      </p>
                      {partner.services.length > 0 && (
                        <p className="mt-1 text-[9px] text-stone">
                          {partner.services.join(" · ")}
                        </p>
                      )}
                      {editingId === partner.id && (
                        <form
                          onSubmit={(event) => void saveEdit(event, partner.id)}
                          className="mt-3 space-y-2 rounded-xl bg-canvas p-3"
                        >
                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              required
                              value={editName}
                              onChange={(event) => setEditName(event.target.value)}
                              placeholder="Name"
                              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] text-ink"
                            />
                            <input
                              value={editPhone}
                              onChange={(event) => setEditPhone(event.target.value)}
                              placeholder="Phone"
                              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] text-ink"
                            />
                            <input
                              required
                              value={editAddress}
                              onChange={(event) => setEditAddress(event.target.value)}
                              placeholder="Address"
                              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] text-ink sm:col-span-2"
                            />
                            <input
                              value={editServices}
                              onChange={(event) => setEditServices(event.target.value)}
                              placeholder="Services (comma-separated)"
                              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] text-ink"
                            />
                            <select
                              value={editPriceTier}
                              onChange={(event) => setEditPriceTier(event.target.value)}
                              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] text-ink"
                            >
                              <option>Budget</option>
                              <option>Standard</option>
                              <option>Mid-range</option>
                              <option>Premium</option>
                            </select>
                            <input
                              value={editNotes}
                              onChange={(event) => setEditNotes(event.target.value)}
                              placeholder="Notes"
                              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] text-ink sm:col-span-2"
                            />
                          </div>
                          <button
                            type="submit"
                            className="rounded-full bg-primary px-4 py-1.5 text-[10px] font-semibold text-on-primary"
                          >
                            Save changes
                          </button>
                        </form>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-[10px] text-stone">
                      <span className="capitalize">{partner.type}</span>
                      <p className="mt-0.5 text-[9px] text-muted">{partner.priceTier}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        disabled={busyId === partner.id}
                        onClick={() => void togglePartnerFlag(partner, "isVerified")}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold transition ${
                          partner.isVerified
                            ? "bg-mint text-forest"
                            : "border border-line bg-canvas text-ash hover:border-stone"
                        }`}
                      >
                        <ShieldCheck size={12} />
                        {partner.isVerified ? "Verified" : "Unverified"}
                      </button>
                    </td>
                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        disabled={busyId === partner.id}
                        onClick={() => void togglePartnerFlag(partner, "isActive")}
                        className={`rounded-full px-3 py-1 text-[10px] font-semibold transition ${
                          partner.isActive
                            ? "bg-stone text-on-stone"
                            : "border border-line bg-canvas text-ash"
                        }`}
                      >
                        {partner.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(partner)}
                          aria-label={`Edit ${partner.name}`}
                          className="rounded-lg border border-line p-1.5 text-stone hover:border-stone"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === partner.id}
                          onClick={() => void deletePartner(partner)}
                          aria-label={`Delete ${partner.name}`}
                          className="rounded-lg border border-line p-1.5 text-stone hover:border-error hover:text-error"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
