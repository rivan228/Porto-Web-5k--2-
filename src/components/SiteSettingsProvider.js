"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  defaultSiteSettings,
  mergeSiteSettings,
} from "@/lib/siteSettingsDefaults";

/**
 * Setting website dari server layout (override Redis + fallback personal),
 * dikirim sebagai initialSettings agar render pertama sudah benar dan
 * tidak ada flicker nama/judul sesudah fetch client. Warna aksen diterapkan ke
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

export default function SiteSettingsProvider({ children, initialSettings }) {
  const [settings] = useState(() => mergeSiteSettings(initialSettings));

  useEffect(() => {
    applyAccent(settings.accent);
  }, [settings.accent]);

  return (
    <SiteSettingsContext.Provider value={settings}>
      {children}
    </SiteSettingsContext.Provider>
  );
}
