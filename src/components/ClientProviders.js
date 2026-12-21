"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, LazyMotion, domAnimation, m } from "framer-motion";
import Navbar from "./Navbar";
const Footer = dynamic(() => import("./Footer"));
const SmoothScroll = dynamic(() => import("./SmoothScroll"), { ssr: false });
import ScrollProgress from "./ScrollProgress";
import PageTransition from "./PageTransition";
import { ThemeProvider } from "./ThemeProvider";
import SiteSettingsProvider from "./SiteSettingsProvider";
import dynamic from "next/dynamic";
import { useState, useEffect } from "react";

const AIAssistant = dynamic(() => import("./AIAssistant"), {
  ssr: false,
});

export default function ClientProviders({ children, initialSettings }) {
  const pathname = usePathname();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const hasIntroduced = sessionStorage.getItem("assistant_introduced");

    if (hasIntroduced) {
      setIsReady(true);
    } else {
      const timer = setTimeout(() => {
        setIsReady(true);
        sessionStorage.setItem("assistant_introduced", "true");
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <LazyMotion features={domAnimation}>
    <ThemeProvider>
    <SiteSettingsProvider initialSettings={initialSettings}>
    <SmoothScroll>
      <ScrollProgress />
      {pathname !== "/aiko" && <Navbar />}

      <AnimatePresence mode="wait">
        <PageTransition key={pathname}>{children}</PageTransition>
      </AnimatePresence>

      {/* 
        We use a persistent wrapper outside the PageTransition 
        to ensure the Assistant NEVER unmounts during navigation.
      */}
      <div style={{ position: "relative", zIndex: 9999 }}>
        <AnimatePresence>
          {isReady && pathname !== "/aiko" && (
            <m.div
              key="ai-assistant-wrapper"
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: "fixed",
                bottom: 0,
                right: 0,
                pointerEvents: "none",
              }}
            >
              <div style={{ pointerEvents: "auto" }}>
                <AIAssistant />
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {pathname !== "/aiko" && <Footer />}
    </SmoothScroll>
    </SiteSettingsProvider>
    </ThemeProvider>
    </LazyMotion>
  );
}
