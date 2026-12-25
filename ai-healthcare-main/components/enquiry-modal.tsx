"use client";

import { FormEvent, useState } from "react";
import { readJson } from "@/lib/json";
import type { Treatment } from "@/lib/types";
import { CheckCircle2, LoaderCircle, PhoneCall, X } from "lucide-react";

export type EnquiryTarget = {
  id: string;
  name: string;
  city: string;
};

export function EnquiryModal({
  facility,
  treatments,
  defaultTreatmentId,
  onClose,
}: {
  facility: EnquiryTarget;
  treatments: Treatment[];
  defaultTreatmentId?: string;
  onClose: () => void;
}) {
  const [treatmentId, setTreatmentId] = useState(defaultTreatmentId ?? "");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState("");

  async function submitEnquiry(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = await readJson<{ id: string }>(
        await fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hospitalId: facility.id,
            treatmentId: treatmentId || null,
            patientName: patientName.trim(),
            patientPhone: patientPhone.trim(),
            message: message.trim(),
          }),
        }),
        "Enquiry could not be sent.",
      );
      setSubmittedId(result.id);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Enquiry could not be sent.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-[440px] rounded-lg border border-hairline bg-surface p-5 shadow-card md:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3">
          <div>
            <p className="text-eyebrow uppercase text-stone">Request callback</p>
            <h2
              id="enquiry-modal-title"
              className="mt-1 font-display text-[22px] font-light text-ink"
            >
              {facility.name}
            </h2>
            <p className="text-caption text-ash">{facility.city}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close callback request"
            className="rounded-full p-1.5 text-stone hover:bg-canvas"
          >
            <X size={16} />
          </button>
        </div>

        {submittedId ? (
          <div className="py-5">
            <div className="flex items-start gap-3 rounded-md border border-hairline bg-sage-pale/30 p-4">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-forest" />
              <div className="text-ui text-ink">
                <p className="font-semibold">Callback request sent</p>
                <p className="mt-1 text-caption text-stone">
                  Reference ID: <span className="font-mono">{submittedId.slice(0, 8)}</span>. The hospital care desk can review and respond in the admin inbox.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full rounded-full bg-stone px-4 py-2.5 text-[12px] font-semibold text-on-stone transition hover:opacity-90"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submitEnquiry} className="mt-4 space-y-3">
            <label className="block text-[10px] font-semibold text-stone">
              Treatment or consultation
              <select
                value={treatmentId}
                onChange={(event) => setTreatmentId(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
              >
                <option value="">General enquiry</option>
                {treatments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[10px] font-semibold text-stone">
              Your name
              <input
                required
                maxLength={120}
                value={patientName}
                onChange={(event) => setPatientName(event.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
              />
            </label>
            <label className="block text-[10px] font-semibold text-stone">
              Phone number
              <input
                required
                type="tel"
                maxLength={20}
                value={patientPhone}
                onChange={(event) => setPatientPhone(event.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
              />
            </label>
            <label className="block text-[10px] font-semibold text-stone">
              Notes <span className="font-normal text-ash">(optional)</span>
              <textarea
                rows={2}
                maxLength={1000}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Preferred dates, room preference, or questions"
                className="mt-1.5 w-full resize-y rounded-xl border border-hairline bg-surface px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[10px] text-red-700">
                {error}
              </p>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-hairline px-4 py-2 text-[11px] font-semibold text-stone hover:border-stone"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-[11px] font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : (
                  <PhoneCall size={13} />
                )}
                {submitting ? "Sending…" : "Send request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
