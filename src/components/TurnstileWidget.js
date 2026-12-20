"use client";
import React, { useEffect, useRef } from "react";

// Widget centang Cloudflare Turnstile. Tanpa NEXT_PUBLIC_TURNSTILE_SITE_KEY
// komponen ini tidak merender apa pun, form tetap jalan seperti biasa.
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

export default function TurnstileWidget({ onToken, resetKey = 0 }) {
  const ref = useRef(null);
  const widgetId = useRef(null);
  const cbRef = useRef(onToken);
  cbRef.current = onToken;

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ref.current) return;
    let cancelled = false;
    const render = () => {
      if (cancelled || !ref.current || !window.turnstile) return;
      if (widgetId.current !== null) {
        try { window.turnstile.reset(widgetId.current); } catch {}
        return;
      }
      widgetId.current = window.turnstile.render(ref.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (token) => cbRef.current?.(token),
        "expired-callback": () => cbRef.current?.(""),
        "error-callback": () => cbRef.current?.(""),
      });
    };
    if (window.turnstile) render();
    else {
      const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
      if (existing) existing.addEventListener("load", render);
      else {
        const s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        s.async = true; s.defer = true; s.onload = render;
        document.head.appendChild(s);
      }
    }
    return () => { cancelled = true; };
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={ref} style={{ margin: "10px 0" }} />;
}
