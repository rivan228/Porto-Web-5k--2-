"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  defaultSiteSettings,
  mergeSiteSettings,
} from "@/lib/siteSettingsDefaults";

/**
 * Setting website dari /api/settings (diubah lewat bot).
 * Render pertama memakai nilai bawaan config statis, lalu diganti
 * override Redis begitu fetch selesai. Warna aksen diterapkan ke
 * CSS variable tema (--accent dan turunannya).
 */

const SiteSettingsContext = createContext(defaultSiteSettings);

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}

function hexToRgb(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!match) return null;
  const int = parseInt(match[1], 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

function shade([r, g, b], factor) {
  const channel = (v) =>
    Math.max(0, Math.min(255, Math.round(v * factor)))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function applyAccent(accent) {
  const rgb = hexToRgb(accent);
  if (!rgb) return;
  const root = document.documentElement;
  const [r, g, b] = rgb;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  root.style.setProperty("--accent", accent);
  root.style.setProperty("--accent-hover", shade(rgb, 0.85));
  root.style.setProperty("--accent-dim", `rgba(${r}, ${g}, ${b}, 0.12)`);
  root.style.setProperty("--accent-rgb", `${r}, ${g}, ${b}`);
  root.style.setProperty("--accent-ink", luminance > 0.65 ? "#111827" : "#ffffff");
}

export default function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaultSiteSettings);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.success) return;
        setSettings(mergeSiteSettings(data.overrides || data.settings));
      })
      .catch(() => {
        // API/Redis belum siap: tetap pakai bawaan config statis.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    applyAccent(settings.accent);
  }, [settings.accent]);

  return (
    <SiteSettingsContext.Provider value={settings}>
      {children}
    </SiteSettingsContext.Provider>
  );
}
