"use client";

import React from "react";
import PageTransition from "@/components/PageTransition";
import ScrollReveal from "@/components/ScrollReveal";
import BotSimulator from "@/components/BotSimulator";
import styles from "./page.module.css";
import { useSiteSettings } from "@/components/SiteSettingsProvider";


export default function BotClient() {
  const site = useSiteSettings();
  return (
    <PageTransition>
      <main className={styles.wrapper}>
        <div className={styles.container}>
          <ScrollReveal>
            <div className={styles.heroHeader}>
              <div className={styles.badge}>
                <i className="fa-solid fa-robot" />
                <span>AI Bot Simulator + Unlimited Intelligence</span>
              </div>
              <h1 className={styles.pageTitle}>{site.botTitle}</h1>
              <p className={styles.pageDesc}>{site.botDesc}</p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <div className={styles.simulatorSection}>
              <BotSimulator />

              <div className={styles.specRow}>
                {site.botSpecs.map((s) => (
                  <div key={s.label} className={styles.specCard}>
                    <div className={styles.specIcon}>
                      <i className={s.icon} />
                    </div>
                    <div className={styles.specInfo}>
                      <span className={styles.specLabel}>{s.label}</span>
                      <span className={styles.specValue}>{s.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </main>
    </PageTransition>
  );
}
