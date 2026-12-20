import config from "@/lib/config";

/**
 * Nilai bawaan seluruh konten yang bisa diubah lewat bot.
 * Dipakai server (siteSettings.js) dan client (SiteSettingsProvider)
 * supaya tampilan tidak kosong sebelum /api/settings menjawab.
 * Override dari Redis menimpa field ini satu per satu; field yang
 * dikosongkan kembali ke nilai bawaan di sini (config statis lama).
 */

export const defaultSiteSettings = {
  // Profil / identitas
  name: config.name,
  fullName: config.fullName,
  handle: config.handle || config.name.toLowerCase(),
  title: `${config.name} — Portofolio`,
  description:
    "Portofolio M. Bagus Rivan Saputra, pelajar SMK jurusan TKJ dari Tulungagung yang mengembangkan bot WhatsApp, website, dan automasi.",
  bio: config.tagline,
  aboutBio:
    "Halo, saya Rivan. Saya pelajar SMK jurusan Teknik Komputer dan Jaringan (TKJ) dari Tulungagung, Jawa Timur. Saya mengembangkan bot WhatsApp multi-device, website, dan tools automasi. Sebagian besar proses coding, pengujian, dan deployment saya kerjakan langsung dari HP.",
  role: config.status,
  age: config.age,
  major: config.major,
  focus: config.focus,
  interests: config.interests,
  avatar: config.profile?.avatarUrl || config.avatar,
  banner: config.profile?.bannerUrl || "",
  logo: config.logoUrl,
  location: config.location,
  city: config.city,
  accent: "#6366f1",

  // Kontak / sosial
  github: config.contact.github.href,
  instagram: "",
  whatsapp: config.contact.whatsapp.href,
  whatsappChannel: config.contact.whatsappChannel.href,
  telegram: config.contact.telegram.href,
  email: "",

  // Hero home
  heroBadge: "Tersedia untuk Proyek & Kolaborasi",
  heroGreeting: "Halo, saya",
  heroPhrases: [
    "WhatsApp Bot Developer",
    "Full-Stack Web Enthusiast",
    "Open Source Contributor",
    "Automation & Tooling",
  ],
  heroStatus: "ready for new projects 🚀",

  // Skills (config + level)
  languages: [...config.languages],
  tools: [...config.tools],
  skillEditingLabel: config.skills.editing.label,
  skillEditingLevel: config.skills.editing.level,
  skillCodingLabel: config.skills.coding.label,
  skillCodingLevel: config.skills.coding.level,

  // Kartu highlight About (domisili/pendidikan/spesialisasi/metode)
  highlights: [
    {
      label: "01. Domisili",
      title: "Tulungagung, Jawa Timur",
      desc: "Kabupaten Tulungagung",
      icon: "fa-solid fa-location-dot",
    },
    {
      label: "02. Pendidikan",
      title: "SMK Jurusan TKJ",
      desc: "Jaringan, Server & Coding",
      icon: "fa-solid fa-graduation-cap",
    },
    {
      label: "03. Spesialisasi",
      title: "WhatsApp Bot Dev",
      desc: "Baileys MD & TypeScript",
      icon: "fa-solid fa-robot",
    },
    {
      label: "04. Metode Pengembangan",
      title: "Vibe Coding",
      desc: "Mengembangkan ide aplikasi dengan bantuan AI, lalu meninjau, menguji, dan menyempurnakan kode secara bertahap.",
      icon: "fa-solid fa-mobile-screen-button",
    },
  ],

  // Mobile Rig & Lab (About)
  rigIntro:
    "Keunikan utama alur kerja saya adalah coding, testing socket, kompilasi TypeScript, hingga deployment bot dijalankan langsung dari smartphone Android tanpa laptop utama:",
  rigTools: [
    {
      name: "Acode Editor",
      tag: "Mobile Monaco IDE",
      desc: "Code editor berbasis Monaco engine di Android. Dilengkapi GitHub integration, syntax highlight, dan instant preview.",
      icon: "/apps/acode.png",
    },
    {
      name: "Termux Linux",
      tag: "Android Subsystem",
      desc: "Terminal Linux penuh di smartphone. Menjalankan Node.js LTS, Git CLI, compiler, dan server bot WhatsApp 24/7.",
      icon: "fa-solid fa-terminal",
    },
    {
      name: "Baileys MD",
      tag: "WhatsApp Web Socket",
      desc: "Arsitektur multi-device WhatsApp tanpa browser headless (Puppeteer/Chromium), sangat hemat RAM & baterai ponsel.",
      icon: "fa-brands fa-whatsapp",
    },
    {
      name: "Alight Motion",
      tag: "VFX & Motion Design",
      desc: "Aplikasi motion graphic tingkat lanjut di mobile untuk keyframe animation, transisi tipografi, dan komposisi video.",
      icon: "/apps/alight-motion.png",
    },
  ],
  ecosystemText:
    "Bot dibangun dengan arsitektur event-driven berbasis Baileys. Mendukung multi-device session, auto-pairing code (tanpa perlu scan QR fisik), plugin modular hot-reload, dan integrasi API AI.",

  // Tech Stack Matrix (About)
  techIntro:
    "Perangkat lunak, bahasa pemrograman, dan ekosistem yang aktif digunakan untuk membangun bot WhatsApp dan aplikasi web komersial.",
  techStack: [
    { name: "TypeScript", category: "Bahasa", desc: "Type safety untuk skala bot besar dan arsitektur modular Baileys.", icon: "fa-brands fa-js" },
    { name: "JavaScript (ESM)", category: "Bahasa", desc: "Bahasa utama untuk event loop, plugin handler, dan automasi.", icon: "fa-brands fa-square-js" },
    { name: "Python", category: "Bahasa", desc: "Scripting praktis, web scraper, dan utilitas data cepat di Termux.", icon: "fa-brands fa-python" },
    { name: "PHP", category: "Bahasa", desc: "Pemrosesan backend web dan integrasi API sederhana.", icon: "fa-brands fa-php" },
    { name: "Next.js", category: "Web & Frontend", desc: "React framework modern dengan App Router, SSR, dan integrasi API.", icon: "fa-solid fa-cube" },
    { name: "React.js", category: "Web & Frontend", desc: "Pembangunan antarmuka reaktif dan komponen modular.", icon: "fa-brands fa-react" },
    { name: "Tailwind CSS", category: "Web & Frontend", desc: "Utility-first styling untuk desain cepat, konsisten, dan responsif.", icon: "fa-solid fa-wind" },
    { name: "Baileys WhatsApp", category: "Bot & Automasi", desc: "Library socket WhatsApp Web Multi-Device tanpa browser Puppeteer.", icon: "fa-brands fa-whatsapp" },
    { name: "Node.js", category: "Bot & Automasi", desc: "Runtime JavaScript server-side untuk menjalankan listener bot.", icon: "fa-brands fa-node-js" },
    { name: "Termux Linux", category: "Database & Tools", desc: "Lingkungan terminal Linux di smartphone Android untuk dev rig.", icon: "fa-solid fa-terminal" },
    { name: "Git & GitHub", category: "Database & Tools", desc: "Version control untuk melacak commit, branch, dan repositori terbuka.", icon: "fa-brands fa-github" },
    { name: "SQLite & MongoDB", category: "Database & Tools", desc: "Penyimpanan database lokal & NoSQL untuk state pengguna bot.", icon: "fa-solid fa-database" },
  ],

  // Perjalanan & pendidikan (timeline About)
  timeline: [
    {
      period: "2026 — SEKARANG",
      role: "Pelajar Jurusan Teknik Komputer & Jaringan (TKJ)",
      org: "SMK di Tulungagung, Jawa Timur",
      desc: "Mempelajari administrasi infrastruktur jaringan komputer, routing Mikrotik, konfigurasi Linux Server, keamanan jaringan, dan manajemen konektivitas fiber optik sambil terus mengembangkan portofolio bot dan web.",
    },
    {
      period: "2025 — 2026",
      role: "WhatsApp Bot Architect & Script Automator",
      org: "Open Source & Proyek Mandiri",
      desc: "Merancang bot WhatsApp multi-device modular berbasis Baileys dan TypeScript. Mengembangkan plugin dinamis, downloader media, integrasi AI, dan sistem auto-responder yang seluruhnya di-coding langsung dari smartphone via Acode & Termux.",
    },
    {
      period: "2023 — 2025",
      role: "Penjual Akun Game & Digital",
      org: "Usaha Mandiri",
      desc: "Mengelola jual-beli akun game, mulai dari membuat listing yang jelas hingga melayani pertanyaan pelanggan dan memastikan proses transaksi berjalan dengan baik.",
    },
  ],

  simulatorTitle: "Coba Bot Simulator",
  simulatorIntro:
    "Coba ngobrol dengan bot di sini. Ketik pesan bebas, tanya coding, atau ketik .menu / .status:",
  rigTitle: "Alur Mobile Development Rig",
  ecosystemTitle: "Ekosistem WhatsApp Bot",
  techTitle: "Matriks Teknologi & Keahlian",
  journeyTitle: "Jejak Langkah & Perjalanan",
  journeyBadge: "Evolusi Skill",

  // CTA About (layanan/kolaborasi)
  ctaTitle: "Tertarik Berkolaborasi atau Diskusi Proyek?",
  ctaText:
    "Terbuka untuk kolaborasi pembuatan web app modern, integrasi bot interaktif, atau konsultasi ide teknologi.",

  // Halaman Contact
  contactTitle: "Mari Terhubung.",
  contactIntro:
    "Memiliki ide proyek, ingin berkolaborasi, atau sekadar menyapa? Silakan hubungi langsung, saya selalu terbuka untuk berdiskusi seputar pengkodean atau bot WhatsApp.",
  contactStatus: "Available for freelance work",
  faqs: [
    {
      question: "Apakah Anda menerima pekerjaan freelance?",
      answer:
        "Terbuka untuk kolaborasi skala kecil, terutama seputar bot WhatsApp dan alat otomatisasi. Karena masih pelajar, waktu pengerjaan menyesuaikan jadwal sekolah.",
    },
    {
      question: "Berapa lama biasanya Anda membalas pesan?",
      answer: "Biasanya dalam 1x24 jam. Paling cepat melalui WhatsApp atau Telegram.",
    },
    {
      question: "Bahasa pemrograman apa yang Anda kuasai?",
      answer:
        "TypeScript, Next.js, JavaScript, Python, dan PHP. Semua dikerjakan langsung dari ponsel menggunakan Acode dan Termux.",
    },
    {
      question: "Layanan apa saja yang Anda tawarkan?",
      answer:
        "Fokus utama pada pengembangan WhatsApp bot (Baileys), otomatisasi sederhana, dan sedikit penyuntingan video menggunakan Alight Motion.",
    },
    {
      question: "Apakah ada dukungan setelah proyek selesai?",
      answer:
        "Tersedia bantuan dasar untuk perbaikan bug ringan setelah proyek selesai, sesuai kesepakatan di awal.",
    },
  ],

  // Halaman Bot Simulator
  botTitle: "Simulator Bot AI & Unlimited Chat Assistant",
  botDesc:
    "Uji coba langsung AI Bot Simulator interaktif modern. Dibangun dengan engine streaming tanpa batas kuota, responsif, dan siap melayani tanya jawab coding, eksplorasi teknologi, maupun simulasi perintah bot interaktif.",
  botSpecs: [
    { icon: "fa-solid fa-microchip", label: "AI Processing", value: "Unlimited AI Streaming Engine" },
    { icon: "fa-solid fa-bolt", label: "Response Latency", value: "< 35ms Streaming Time" },
    { icon: "fa-solid fa-layer-group", label: "Web Architecture", value: "Next.js 15 + Edge Routing" },
    { icon: "fa-solid fa-mobile-screen", label: "Dev Environment", value: "Mobile Rig (Acode + Termux)" },
  ],

  // Footer
  footerText: "All rights reserved.",
};

/** Gabung override (dari Redis/API) di atas bawaan, field kosong = bawaan. */
export function mergeSiteSettings(overrides) {
  const merged = { ...defaultSiteSettings };
  if (!overrides || typeof overrides !== "object") return merged;
  for (const key of Object.keys(defaultSiteSettings)) {
    const value = overrides[key];
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    merged[key] = value;
  }
  // Judul tab mengikuti nama hasil override bila judul tidak diatur sendiri,
  // supaya tidak tertinggal nama template bawaan config.
  if (overrides.name && !overrides.title) {
    merged.title = `${merged.name} — Portofolio`;
  }
  return merged;
}
