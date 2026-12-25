"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { KeyRound, Lock, Unlock } from "lucide-react";

const ADMIN_KEY_STORAGE = "aarogyapath-admin-key";

export function adminAuthHeaders(key: string, json = true): HeadersInit {
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(key ? { Authorization: `Bearer ${key}` } : {}),
  };
}

export function useAdminKey() {
  const [adminKey, setAdminKey] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAdminKey(window.sessionStorage.getItem(ADMIN_KEY_STORAGE) ?? "");
    setReady(true);
  }, []);

  const saveAdminKey = useCallback((value: string) => {
    const trimmed = value.trim();
    setAdminKey(trimmed);
    if (trimmed) window.sessionStorage.setItem(ADMIN_KEY_STORAGE, trimmed);
    else window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  }, []);

  const clearAdminKey = useCallback(() => {
    setAdminKey("");
    window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  }, []);

  return { adminKey, ready, saveAdminKey, clearAdminKey };
}

type AdminKeyBarProps = {
  inputId?: string;
  adminKey: string;
  onSave: (value: string) => void;
  onClear: () => void;
};

export function AdminKeyBar({
  inputId = "admin-key",
  adminKey,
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
            ? "Session key active for administrator reads and writes."
            : "ADMIN_API_KEY is required to read and update administrator data."}
        </p>
      </div>
      <div className="flex w-full max-w-[360px] flex-wrap items-center gap-2">
        <input
          id={inputId}
          type="password"
          autoComplete="current-password"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Enter ADMIN_API_KEY"
          className="min-w-[180px] flex-1 rounded-lg border border-line bg-white px-3 py-2 text-[10px] text-ink outline-none focus:border-forest"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#185c47]"
        >
          <Unlock size={12} /> {adminKey ? "Update" : "Unlock"}
        </button>
        {adminKey && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-2 text-[10px] font-semibold text-stone hover:border-forest"
          >
            <Lock size={12} /> Clear
          </button>
        )}
      </div>
    </form>
  );
}
