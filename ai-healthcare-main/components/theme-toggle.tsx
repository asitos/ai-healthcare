"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const storageKey = "medibot-theme";

function resolveCurrentTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(resolveCurrentTheme());
  }, []);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
    setTheme(next);
  }

  const isDark = theme === "dark";
  const label = theme === null ? "Toggle color theme" : isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-2 text-[12px] font-medium text-stone transition hover:border-stone hover:text-ink"
    >
      {isDark ? <Sun size={15} /> : <Moon size={15} />}
      {!compact && <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>}
    </button>
  );
}
