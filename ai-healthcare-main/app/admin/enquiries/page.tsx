"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { readJson } from "@/lib/json";
import type { Hospital } from "@/lib/types";
import {
  CheckCircle2,
  Inbox,
  KeyRound,
  LoaderCircle,
  PhoneCall,
  Save,
} from "lucide-react";

type EnquiryStatus = "New" | "Contacted" | "Scheduled" | "Closed";
type Enquiry = {
  id: string;
  hospitalId: string;
  hospitalName: string;
  hospitalCity: string;
  treatmentId: string | null;
  treatmentName: string | null;
  patientName: string;
  patientPhone: string;
  message: string;
  status: EnquiryStatus;
  adminNote: string;
  createdAt: string;
};

const statuses: EnquiryStatus[] = ["New", "Contacted", "Scheduled", "Closed"];

function authHeaders(key: string) {
  return {
    "Content-Type": "application/json",
    ...(key ? { Authorization: `Bearer ${key}` } : {}),
  };
}

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [facilities, setFacilities] = useState<Hospital[]>([]);
  const [hospitalFilter, setHospitalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [drafts, setDrafts] = useState<
    Record<string, { status: EnquiryStatus; adminNote: string }>
  >({});
  const [adminKey, setAdminKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadEnquiries = useCallback(
    async (key: string, hospitalId: string, status: string) => {
      setLoading(true);
      setError("");
      try {
        const query = new URLSearchParams();
        if (hospitalId) query.set("hospitalId", hospitalId);
        if (status) query.set("status", status);
        const result = await readJson<{ enquiries: Enquiry[] }>(
          await fetch(`/api/admin/enquiries?${query}`, {
            headers: authHeaders(key),
          }),
          "Enquiries could not be loaded.",
        );
        setEnquiries(result.enquiries);
        setDrafts(
          Object.fromEntries(
            result.enquiries.map((item) => [
              item.id,
              { status: item.status, adminNote: item.adminNote },
            ]),
          ),
        );
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Enquiries could not be loaded.",
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const storedKey =
      window.sessionStorage.getItem("aarogyapath-admin-key") ?? "";
    setAdminKey(storedKey);
    fetch("/api/facilities")
      .then((res) =>
        readJson<{ facilities: Hospital[] }>(res, "Facilities could not be loaded."),
      )
      .then((data) => setFacilities(data.facilities))
      .catch(() => {});
  }, []);

  useEffect(() => {
    void loadEnquiries(adminKey, hospitalFilter, statusFilter);
  }, [adminKey, hospitalFilter, statusFilter, loadEnquiries]);

  function updateAdminKey(value: string) {
    setAdminKey(value);
    if (value) window.sessionStorage.setItem("aarogyapath-admin-key", value);
    else window.sessionStorage.removeItem("aarogyapath-admin-key");
  }

  async function saveEnquiry(event: FormEvent, id: string) {
    event.preventDefault();
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    setError("");
    setNotice("");
    try {
      await readJson(
        await fetch("/api/admin/enquiries", {
          method: "PATCH",
          headers: authHeaders(adminKey),
          body: JSON.stringify({
            id,
            status: draft.status,
            adminNote: draft.adminNote,
          }),
        }),
        "Enquiry could not be updated.",
      );
      setEnquiries((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, status: draft.status, adminNote: draft.adminNote }
            : item,
        ),
      );
      setNotice("Enquiry status and note updated.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Enquiry could not be updated.",
      );
    } finally {
      setSavingId("");
    }
  }

  return (
    <AppShell
      mode="admin"
      title="Respond to patient callback requests."
      subtitle="Review incoming enquiries, update follow-up status, and keep internal care desk notes."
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
          <label htmlFor="admin-enquiries-key" className="text-[10px] font-semibold text-ink">
            Administrator access key
          </label>
          <p className="mt-0.5 text-[9px] text-muted">
            Local development allows demo writes. Production requires ADMIN_API_KEY.
          </p>
        </div>
        <input
          id="admin-enquiries-key"
          type="password"
          autoComplete="current-password"
          value={adminKey}
          onChange={(event) => updateAdminKey(event.target.value)}
          placeholder="Enter configured key"
          className="w-full max-w-[280px] rounded-lg border border-line bg-white px-3 py-2 text-[10px] text-ink outline-none focus:border-forest"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
        <label className="min-w-[220px] flex-1 text-[10px] font-semibold text-stone">
          Hospital
          <select
            value={hospitalFilter}
            onChange={(event) => setHospitalFilter(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] font-medium text-ink outline-none focus:border-forest"
          >
            <option value="">All hospitals</option>
            {facilities.map((facility) => (
              <option key={facility.id} value={facility.id}>
                {facility.name} · {facility.city}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-[160px] flex-1 text-[10px] font-semibold text-stone">
          Status
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] font-medium text-ink outline-none focus:border-forest"
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <span className="rounded-full bg-mint px-3 py-2 text-[10px] font-semibold text-forest">
          {enquiries.length} enquiries
        </span>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-[11px] text-muted">
          <LoaderCircle size={15} className="animate-spin" /> Loading enquiries…
        </div>
      ) : enquiries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <Inbox size={22} className="mx-auto text-ash" />
          <p className="mt-3 text-[13px] font-semibold text-ink">No enquiries match this filter</p>
          <p className="mt-1 text-[11px] text-muted">
            Callback requests submitted from Discovery or Compare will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((item) => {
            const draft = drafts[item.id] ?? {
              status: item.status,
              adminNote: item.adminNote,
            };
            return (
              <form
                key={item.id}
                onSubmit={(event) => void saveEnquiry(event, item.id)}
                className="rounded-2xl border border-line bg-white p-5 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[14px] font-semibold text-ink">
                        {item.patientName}
                      </h2>
                      <a
                        href={`tel:${item.patientPhone}`}
                        className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-0.5 text-[10px] font-semibold text-stone hover:text-ink"
                      >
                        <PhoneCall size={11} /> {item.patientPhone}
                      </a>
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {item.hospitalName} ({item.hospitalCity})
                      {item.treatmentName ? ` · ${item.treatmentName}` : ""}
                    </p>
                    {item.message && (
                      <p className="mt-2 rounded-md bg-canvas px-3 py-2 text-[11px] text-stone">
                        “{item.message}”
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] text-ash">{item.createdAt}</span>
                </div>

                <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[170px_1fr_auto] sm:items-end">
                  <label className="text-[10px] font-semibold text-stone">
                    Status
                    <select
                      value={draft.status}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [item.id]: {
                            ...draft,
                            status: event.target.value as EnquiryStatus,
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[10px] font-semibold text-stone">
                    Hospital reply note
                    <input
                      maxLength={1000}
                      value={draft.adminNote}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [item.id]: {
                            ...draft,
                            adminNote: event.target.value,
                          },
                        }))
                      }
                      placeholder="Callback notes or scheduled slot"
                      className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-ink outline-none focus:border-forest"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingId === item.id}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[11px] font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50"
                  >
                    {savingId === item.id ? (
                      <LoaderCircle size={13} className="animate-spin" />
                    ) : (
                      <Save size={13} />
                    )}
                    Save update
                  </button>
                </div>
              </form>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
