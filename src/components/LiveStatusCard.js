"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import styles from "./LiveStatusCard.module.css";
import config from "@/lib/config";
import { useSiteSettings } from "./SiteSettingsProvider";


export default function LiveStatusCard() {
  const site = useSiteSettings();
  const activities = [
    {
      label: "CODING",
      value: config.codingApp.name,
      detail: "Ngoprek WhatsApp bot dari HP",
      image: config.codingApp.icon,
    },
    {
      label: "EDITING",
      value: config.editingApp.name,
      detail: "Lagi bikin project edit baru",
      image: config.editingApp.icon,
    },
    {
      label: "STATUS",
      value: site.role,
      detail: site.major,
      icon: "fa-solid fa-graduation-cap",
    },
  ];
  
  const [activeIndex, setActiveIndex] = useState(0);

  const bannerVideoRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % activities.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Video banner jangan terus decode saat sudah discroll lewat —
  // itu salah satu penyebab scroll patah-patah di HP.
  useEffect(() => {
    const video = bannerVideoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.05 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const activity = activities[activeIndex];
  const avatarSrc = site.avatar;
  const bannerSrc = site.banner;
  const isBannerVideo =
    bannerSrc && /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(bannerSrc);

  return (
    <div className={styles.card}>
      {bannerSrc && (
        <div className={styles.bannerWrapper}>
          {isBannerVideo ? (
            <video
              ref={bannerVideoRef}
              className={styles.banner}
              src={bannerSrc}
              autoPlay
              loop
              muted
              playsInline
            />
          ) : (
            <img src={bannerSrc} alt="" className={styles.banner} />
          )}
        </div>
      )}

      <div className={styles.cardContent}>
        <div className={styles.topInfo}>
          <div className={styles.dotWrapper}>
            <span className={styles.dotPulse} style={{ background: "#22c55e" }} />
            <span className={styles.dot} style={{ background: "#22c55e" }} />
          </div>
          <span className={styles.statusText}>LIVE STATUS</span>
          <div className={styles.liveIndicator}>
            <span className={styles.liveLabel}>ON</span>
            <div className={styles.signal}>
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <div className={styles.profileSection}>
          <div className={styles.avatarWrapper}>
            <Image
              src={avatarSrc}
              alt=""
              width={48}
              height={48}
              sizes="48px"
              className={styles.avatar}
            />
          </div>
          <div className={styles.info}>
            <p className={styles.name}>{site.name}</p>
            <p className={styles.customStatus}>{site.bio}</p>
          </div>
        </div>

        <div className={styles.activitySection}>
          <div className={styles.activityBox}>
            <div className={styles.activityItem}>
              <div className={styles.activityIcon}>
                {activity.image ? (
                  <img
                    src={activity.image}
                    alt={activity.value}
                    className={styles.activityImage}
                  />
                ) : (
                  <i className={activity.icon} />
                )}
              </div>
              <div className={styles.activityText}>
                <span className={styles.activityLabel}>{activity.label}</span>
                <span className={styles.activityValue}>{activity.value}</span>
                <span className={styles.activityDetail}>{activity.detail}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
