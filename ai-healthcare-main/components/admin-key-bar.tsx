"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import type { AdminOrgSession } from "@/lib/admin-orgs";
import { ArrowRight, Building2, Check, KeyRound, Lock, LogOut } from "lucide-react";

const ADMIN_KEY_STORAGE = "aarogyapath-admin-key";

export function adminAuthHeaders(key: string, json = true): HeadersInit {
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(key ? { Authorization: `Bearer ${key}` } : {}),
  };
}

export function useAdminKey() {
  const router = useRouter();
  const [adminKey, setAdminKey] = useState("");
  const [orgSession, setOrgSession] = useState<AdminOrgSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const storedKey = window.sessionStorage.getItem(ADMIN_KEY_STORAGE) ?? "";
    setAdminKey(storedKey);

    fetch("/api/admin/login", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; org?: AdminOrgSession | null } | null) => {
        if (!active) return;
        setOrgSession(data?.authenticated && data.org ? data.org : null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const saveAdminKey = useCallback((value: string) => {
    const trimmed = value.trim();
    setAdminKey(trimmed);
    if (trimmed) window.sessionStorage.setItem(ADMIN_KEY_STORAGE, trimmed);
    else window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  }, []);

  const clearAdminKey = useCallback(async () => {
    setAdminKey("");
    window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    if (orgSession) {
      setOrgSession(null);
      await fetch("/api/admin/login", { method: "DELETE" }).catch(() => {});
      router.replace("/admin/login");
      router.refresh();
    }
  }, [orgSession, router]);

  return { adminKey, orgSession, ready, saveAdminKey, clearAdminKey };
}

type AdminKeyBarProps = {
  inputId?: string;
  adminKey: string;
  orgSession?: AdminOrgSession | null;
  onSave: (value: string) => void;
  onClear: () => void | Promise<void>;
};

export function AdminKeyBar({
  inputId = "admin-key",
  adminKey,
  orgSession = null,
  onSave,
  onClear,
}: AdminKeyBarProps) {
  const [draft, setDraft] = useState(adminKey);

  useEffect(() => {
    setDraft(adminKey);
  }, [adminKey]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSave(draft);
  }

  if (orgSession) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
            <Building2 size={16} />
          </span>
          <div>
            <p className="text-[11px] font-semibold text-ink">
              {orgSession.hospitalName} ({orgSession.city})
            </p>
            <p className="text-[10px] text-muted">
              {orgSession.email} · {orgSession.role}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3 py-1.5 text-[10px] font-semibold text-stone transition hover:border-forest"
          >
            Switch org <ArrowRight size={11} />
          </Link>
          <button
            type="button"
            onClick={() => void onClear()}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold text-stone transition hover:border-error hover:text-error"
          >
            <LogOut size={11} /> Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#e7e4d7] bg-[#fffdf7] p-4"
    >
      <KeyRound size={16} className="text-[#9b7a3d]" />
      <div className="min-w-[220px] flex-1">
        <label htmlFor={inputId} className="text-[10px] font-semibold text-ink">
          Administrator access key
        </label>
        <p className="mt-0.5 text-[9px] text-muted">
          {adminKey
            ? "Session key active for administrator actions."
            : "Sign in with hospital credentials or enter admin key."}
        </p>
      </div>
      <div className="flex w-full max-w-[440px] flex-wrap items-center gap-2">
        <input
          id={inputId}
          type="password"
          autoComplete="current-password"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Enter admin key"
          className="min-w-[160px] flex-1 rounded-lg border border-line bg-white px-3 py-2 text-[10px] text-ink outline-none focus:border-forest"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#185c47]"
        >
          <Check size={12} /> {adminKey ? "Update" : "Apply"}
        </button>
        {adminKey && (
          <button
            type="button"
            onClick={() => void onClear()}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-2 text-[10px] font-semibold text-stone hover:border-forest"
          >
            <Lock size={12} /> Clear
          </button>
        )}
        <Link
          href="/admin/login"
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-2 text-[10px] font-semibold text-forest hover:border-forest"
        >
          Hospital login <ArrowRight size={11} />
        </Link>
      </div>
    </form>
  );
}
