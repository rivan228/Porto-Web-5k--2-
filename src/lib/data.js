const projects = [
  {
    id: "arisu-sakayanagi",
    title: "Arisu-Sakayanagi",
    description:
      "WhatsApp bot berbasis custom Baileys fork dengan arsitektur plugin ESM, fitur RPG, dan sistem database lowdb.",
    language: "Node.js",
    tags: ["Node.js", "Baileys", "WhatsApp Bot", "ESM"],
    github: "https://github.com/NimzzAI/Arisu-Sakayanagi",
    featured: true,
  },
  {
    id: "whatsapp-pastebin",
    title: "WA-Pastebin",
    description:
      "Halaman pastebin multi-bahasa untuk berbagi dan mengunduh kode, dibuat khusus untuk kebutuhan sharing snippet bot.",
    language: "Next.js",
    tags: ["Next.js", "JavaScript", "Tools"],
    github: "https://github.com/NimzzAI",
    featured: true,
  },
  {
    id: "rest-api-platform",
    title: "REST API Platform",
    description:
      "Platform REST API dinamis di atas Cloudflare Workers dengan endpoint tersimpan di Supabase dan dashboard admin.",
    language: "JavaScript",
    tags: ["Cloudflare Workers", "Supabase", "JavaScript"],
    github: "https://github.com/NimzzAI",
    featured: true,
  },
];

// Tambahkan project manual di sini. Simpan gambar di public/projects/ lalu pakai path seperti "/projects/tugas.png".
export const manualProjects = [
  {
    id: "niki-cdn",
    title: "Niki CDN",
    description:
      "Layanan upload file & paste teks dengan link pendek permanen, lengkap dengan preview media dan API publik untuk tourl.",
    language: "JavaScript",
    tags: ["Cloudflare Workers", "JavaScript", "File Hosting", "Tools"],
    image: "/projects/niki-cdn-preview.svg",
    imageAlt: "Preview Niki CDN",
    href: "https://niki-cdn.localhost.cc",
    featured: true,
  },
  {
    id: "kalkulator-bangun-datar",
    title: "Kalkulator Luas Bangun Datar",
    description:
      "Aplikasi kalkulator interaktif untuk menghitung luas berbagai jenis bangun datar (persegi, segitiga, lingkaran, trapesium, jajar genjang, dll) secara instan dan akurat.",
    language: "JavaScript",
    image: "/projects/calculator-preview.png",
    imageAlt: "Preview Kalkulator Luas Bangun Datar",
    tags: ["JavaScript", "HTML5", "CSS3", "Calculator", "Tools"],
    href: "/calculator/index.html",
    featured: true,
  },
];

export function getPortfolioProjects(githubProjects) {
  const sourceProjects = githubProjects.length > 0 ? githubProjects : projects;
  const seen = new Set();

  return [...manualProjects, ...sourceProjects].filter((project) => {
    const keys = [
      project.id && `id:${project.id}`,
      project.github && `github:${project.github}`,
    ].filter(Boolean);

    if (keys.some((key) => seen.has(key))) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  });
}

// Ubah project dinamis (dari Redis/API, lihat projectsStore.js) jadi
// bentuk kartu yang sama dengan project manual/GitHub. Kartunya membuka
// halaman detail internal /project/<slug>, bukan link eksternal.
export function toDynamicProjectCard(project) {
  return {
    id: `dynamic-${project.slug}`,
    slug: project.slug,
    title: project.title,
    description: project.description,
    language: project.language || project.category || project.tags?.[0] || "Project",
    category: project.category || undefined,
    image: project.image || undefined,
    imageAlt: `Tampilan ${project.title}`,
    tags: project.tags || [],
    href: `/project/${project.slug}`,
    featured: project.featured === true,
    dynamic: true,
  };
}

export function getFeaturedProjects(githubProjects) {
  const portfolioProjects = getPortfolioProjects(githubProjects);
  const manualFeatured = portfolioProjects.filter(
    (project) => manualProjects.includes(project) && project.featured,
  );
  const otherProjects = portfolioProjects.filter(
    (project) => !manualProjects.includes(project),
  );

  return [...manualFeatured, ...otherProjects].slice(0, 3);
}

export default projects;
