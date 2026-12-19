"use client";

import styles from "./Footer.module.css";
import { useSiteSettings } from "./SiteSettingsProvider";

export default function Footer() {
  const site = useSiteSettings();
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p className={styles.copy}>
          © {new Date().getFullYear()} {site.name}. {site.footerText}
        </p>

        <div className={styles.links}>
          <a
            href={site.github}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.link}
          >
            <i className="fa-brands fa-github" /> GitHub
          </a>
          {site.instagram && (
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className={styles.link}>
              <i className="fa-brands fa-instagram" /> Instagram
            </a>
          )}
          {site.whatsapp && (
            <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={styles.link}>
              <i className="fa-brands fa-whatsapp" /> WhatsApp
            </a>
          )}
          {site.email && (
            <a href={`mailto:${site.email}`} className={styles.link}>
              <i className="fa-solid fa-envelope" /> Email
            </a>
          )}
          <button onClick={scrollToTop} className={styles.backTop}>
            <i className="fa-solid fa-arrow-up" /> Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}
