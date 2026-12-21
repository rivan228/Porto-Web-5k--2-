import "./globals.css";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";

const inter = Inter({ subsets: ["latin"], weight: ["300","400","500","600","700"], display: "swap", variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["500","600","700","800"], display: "swap", variable: "--font-jakarta" });
// Preload: font mono dipakai terminal hero di atas fold; tanpa preload
// swap-nya terlambat dan menggeser tinggi terminal (CLS).
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400","500","600","700"], display: "swap", variable: "--font-jetbrains" });
import ClientProviders from "@/components/ClientProviders";
const Analytics = () => null;
import config from "@/lib/config";
import { getSiteSettingsSafe } from "@/lib/siteSettings";
import {
  faviconMetadata,
  resolveAppleIcon,
  resolveSiteFavicon,
} from "@/lib/favicon";

export async function generateViewport() {
  const site = await getSiteSettingsSafe();
  return {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
    themeColor: site.accent || "#090a10",
  };
}

export async function generateMetadata() {
  const site = await getSiteSettingsSafe();
  return {
    metadataBase: new URL(config.siteUrl),
    title: { template: "%s", default: site.title },
    description: site.description,
    keywords: ["developer", "portofolio", site.name, "whatsapp bot", "baileys", "javascript", "typescript", "nextjs"],
    authors: [{ name: site.name }],
    creator: site.name,
    // Favicon dinamis dari setting logo (fallback avatar, lalu statis),
    // sama persis dengan tag <link> manual di RootLayout di bawah.
    icons: faviconMetadata(site),
    openGraph: {
      title: site.title,
      description: site.description,
      url: config.siteUrl,
      siteName: `Portofolio ${site.name}`,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: `Pratinjau portofolio ${site.name}` }],
      locale: "id_ID",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: site.title,
      description: site.description,
      images: ["/og-image.png"],
    },
    robots: { index: true, follow: true },
  };
}

import { Suspense } from "react";
import { getProjects } from "@/lib/github";
import Script from "next/script";

async function ProjectPrefetcher() {
  try {
    await getProjects();
  } catch (e) {}
  return null;
}

export default async function RootLayout({ children }) {
  const site = await getSiteSettingsSafe();
  const favicon = resolveSiteFavicon(site);
  const appleIcon = resolveAppleIcon(favicon);
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.fullName,
    alternateName: site.name,
    url: config.siteUrl,
    image: `${config.siteUrl}/og-image.png`,
    jobTitle: site.role,
    description:
      "Developer asal Indonesia dan pelajar SMK jurusan Teknik Komputer dan Jaringan (TKJ), fokus pada pengembangan WhatsApp bot, automasi, dan aplikasi web.",
    nationality: {
      "@type": "Country",
      name: "Indonesia",
    },
    knowsAbout: [
      "Pengembangan WhatsApp Bot",
      "Baileys",
      "Otomatisasi",
      "JavaScript",
      "TypeScript",
      "Python",
      "PHP",
      "Next.js",
      "Pengembangan Web",
    ],
    knowsLanguage: ["id", "en"],
    sameAs: [site.github, site.instagram, site.whatsappChannel, site.telegram].filter(Boolean),
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: `Portofolio ${site.name}`,
    url: config.siteUrl,
    description:
      "Portofolio Rivan — pelajar TKJ yang menyukai penyuntingan dan pengembangan WhatsApp bot.",
    inLanguage: "id-ID",
    author: {
      "@type": "Person",
      name: site.fullName,
    },
  };

  return (
    <html lang="id" suppressHydrationWarning className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <head>
        <link rel="icon" href={favicon.url} type={favicon.type} sizes="any" />
        <link rel="shortcut icon" href={favicon.url} type={favicon.type} />
        <link
          rel="apple-touch-icon"
          href={appleIcon.url}
          type={appleIcon.type}
          sizes={appleIcon.sizes}
        />
        <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossOrigin="anonymous" />
        <link
          id="font-awesome-css"
          rel="preload"
          as="style"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var l=document.getElementById("font-awesome-css");function a(){l.rel="stylesheet";}if(l.sheet){a();}else{l.addEventListener("load",a);}})();`,
          }}
        />
        <noscript>
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css" />
        </noscript>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt" />
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var mode=localStorage.getItem("theme-mode");var stored=localStorage.getItem("theme");var t;if(mode==="manual"&&(stored==="light"||stored==="dark")){t=stored;}else{t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <Script
          id="json-ld-person"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <Script
          id="json-ld-website"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <ClientProviders initialSettings={site}>{children}</ClientProviders>
        <Suspense fallback={null}>
          <ProjectPrefetcher />
        </Suspense>
        <Analytics />
      </body>
    </html>
  );
}