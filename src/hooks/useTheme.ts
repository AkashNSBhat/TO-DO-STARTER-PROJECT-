import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";

export type Theme = "dark" | "light" | "midnight" | "nord" | "sunset" | "forest";

export interface ThemeMeta {
  id: Theme;
  name: string;
  category: "dark" | "light";
  subtitle: string;
  preview: {
    bg: string;
    card: string;
    accent: string;
    border: string;
  };
}

export const THEMES_LIST: ThemeMeta[] = [
  {
    id: "dark",
    name: "Obsidian Slate",
    category: "dark",
    subtitle: "Classic Material Slate",
    preview: {
      bg: "#1b1d21",
      card: "#24272e",
      accent: "#1a73e8",
      border: "#343944",
    },
  },
  {
    id: "light",
    name: "Clean Light",
    category: "light",
    subtitle: "Daytime High Contrast",
    preview: {
      bg: "#f6f8fc",
      card: "#ffffff",
      accent: "#1a73e8",
      border: "#e2e8f0",
    },
  },
  {
    id: "midnight",
    name: "Deep Midnight",
    category: "dark",
    subtitle: "AMOLED Navy & Sapphire",
    preview: {
      bg: "#0b0f19",
      card: "#111827",
      accent: "#0ea5e9",
      border: "#243044",
    },
  },
  {
    id: "nord",
    name: "Nordic Frost",
    category: "dark",
    subtitle: "Arctic Slate & Glacial Cyan",
    preview: {
      bg: "#242933",
      card: "#2e3440",
      accent: "#88c0d0",
      border: "#434c5e",
    },
  },
  {
    id: "sunset",
    name: "Sunset Ember",
    category: "dark",
    subtitle: "Warm Stone & Terracotta",
    preview: {
      bg: "#1c1917",
      card: "#292524",
      accent: "#f59e0b",
      border: "#44403c",
    },
  },
  {
    id: "forest",
    name: "Emerald Pine",
    category: "dark",
    subtitle: "Deep Evergreen & Jade",
    preview: {
      bg: "#0d1614",
      card: "#13221f",
      accent: "#10b981",
      border: "#27473f",
    },
  },
];

const VALID_THEMES: Theme[] = ["dark", "light", "midnight", "nord", "sunset", "forest"];

const THEME_STORAGE_KEY = "daymark_theme";

/**
 * Resolves the initial theme using the priority:
 * 1. localStorage ("daymark_theme")
 * 2. System preference via window.matchMedia
 * 3. Default fallback to "dark"
 */
function getInitialTheme(): Theme {
  if (typeof window === "undefined") {
    return "dark";
  }

  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as Theme;
    if (saved && VALID_THEMES.includes(saved)) {
      return saved;
    }

    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      return "light";
    }
  } catch (err) {
    console.warn("[DAYMARK] Could not access localStorage or matchMedia:", err);
  }

  return "dark";
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);

  // Apply theme to document element and persist to storage
  useEffect(() => {
    const root = document.documentElement;

    if (theme === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
      root.style.colorScheme = "light";
    } else {
      root.classList.add("dark");
      root.classList.remove("light");
      root.style.colorScheme = "dark";
    }

    root.setAttribute("data-theme", theme);

    // Persist synchronously to localStorage
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (err) {
      console.warn("[DAYMARK] Failed to save theme in localStorage:", err);
    }

    // Persist asynchronously to SQLite app_settings if running in native Tauri
    const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
    if (isTauri) {
      invoke("set_app_setting", { key: "theme", value: theme }).catch(() => {
        // Silently catch if command is not yet registered in M1
      });
    }
  }, [theme]);

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const idx = VALID_THEMES.indexOf(prev);
      const nextIdx = (idx + 1) % VALID_THEMES.length;
      return VALID_THEMES[nextIdx];
    });
  }, []);

  return { theme, toggleTheme, setTheme, themes: THEMES_LIST };
}
