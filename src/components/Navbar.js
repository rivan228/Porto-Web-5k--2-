"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { m, AnimatePresence } from "framer-motion";
import styles from "./Navbar.module.css";
import { useSiteSettings } from "./SiteSettingsProvider";
import { useTheme } from "./ThemeProvider";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/sertifikat", label: "Sertifikat" },
  { href: "/cv", label: "CV" },
  { href: "/bot", label: "Bot Simulator" },
  { href: "/aiko", label: "Aiko Live" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const site = useSiteSettings();

  useEffect(() => {
    let ticking = false;
    let last = false;
    const update = () => {
      ticking = false;
      const next = window.scrollY > 30;
      if (next !== last) {
        last = next;
        setScrolled(next);
      }
    };
    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <m.header
        className={`${styles.navbar} ${scrolled ? styles.scrolled : ""}`}
      >
        <div className={styles.inner}>
          <Link href="/" className={styles.logo}>
            <Image
              src={site.logo}
              alt=""
              sizes="28px"
              className={styles.logoIcon}
              width={28}
              height={28}
            />
            <span>{site.name}</span>
          </Link>

          <nav className={styles.nav}>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.navLink} ${pathname === link.href ? styles.active : ""}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions}>
            <a
              href={site.github}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.githubBtn}
              aria-label="GitHub Profile"
            >
              <i className="fa-brands fa-github" aria-hidden="true" />
              <span>{site.handle}</span>
            </a>

            <button
              type="button"
              className={styles.themeToggle}
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"
              }
            >
              {mounted && (
                <i
                  className={
                    theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon"
                  }
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              className={`${styles.menuBtn} ${menuOpen ? styles.menuOpen : ""}`}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              <span className={styles.menuLine} />
              <span className={styles.menuLine} />
              <span className={styles.menuLine} />
            </button>
          </div>
        </div>
      </m.header>

      <AnimatePresence>
        {menuOpen && (
          <m.div
            className={styles.mobileMenu}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {links.map((link, i) => (
              <m.div
                key={link.href}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
              >
                <Link
                  href={link.href}
                  className={`${styles.mobileLink} ${pathname === link.href ? styles.active : ""}`}
                >
                  {link.label}
                </Link>
              </m.div>
            ))}

            <m.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: links.length * 0.05, duration: 0.3 }}
              style={{ display: "flex", gap: "12px", marginTop: "16px" }}
            >
              <a
                href={site.github}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.githubBtn}
                style={{ display: "inline-flex" }}
              >
                <i className="fa-brands fa-github" aria-hidden="true" />
                <span>GitHub {site.handle}</span>
              </a>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
