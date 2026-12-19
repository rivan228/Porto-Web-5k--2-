import { Suspense } from "react";
import ProjectList from "@/components/ProjectList";
import { getPortfolioProjects, toDynamicProjectCard } from "@/lib/data";
import { getProjects } from "@/lib/github";
import {
  listHiddenProjectSlugs,
  listProjects,
  slugify,
} from "@/lib/projectsStore";
import config from "@/lib/config";
import Script from "next/script";
import Loading from "./loading";

export const metadata = {
  title: "Proyek — Karya yang Pernah Dibuat",
  description:
    "Kumpulan karya dan project Rivan, termasuk project tugas yang ditambahkan manual serta project open-source dari GitHub.",
};

// Project dinamis (dari bot/API) harus langsung tampil begitu ditambah,
// jadi halaman ini tidak di-cache; data GitHub-nya sendiri tetap
// di-revalidate 60 detik di dalam getProjects().
export const dynamic = "force-dynamic";

async function getDynamicProjectCards() {
  try {
    const dynamicProjects = await listProjects();
    return dynamicProjects.map(toDynamicProjectCard);
  } catch (err) {
    // Redis belum dikonfigurasi / gangguan: tampilkan daftar statis saja.
    console.error("Gagal memuat project dinamis:", err);
    return [];
  }
}

async function ProjectData() {
  const [githubProjects, dynamicCards, hiddenSlugs] = await Promise.all([
    getProjects(),
    getDynamicProjectCards(),
    listHiddenProjectSlugs().catch(() => []),
  ]);
  const hidden = new Set(hiddenSlugs);
  // Project bawaan yang dihapus lewat bot (delkonten) disembunyikan.
  const staticProjects = getPortfolioProjects(githubProjects).filter(
    (p) =>
      !hidden.has(slugify(p.id || "")) && !hidden.has(slugify(p.title || "")),
  );

  // Project dinamis di depan; buang project statis/GitHub yang slug/id
  // atau judulnya sama supaya tidak tampil dobel.
  const dynamicSlugs = new Set(dynamicCards.map((p) => p.slug));
  const dynamicTitles = new Set(
    dynamicCards.map((p) => p.title.trim().toLowerCase()),
  );
  const projects = [
    ...dynamicCards,
    ...staticProjects.filter(
      (p) =>
        !dynamicSlugs.has(p.id) &&
        !dynamicTitles.has(String(p.title || "").trim().toLowerCase()),
    ),
  ];

  // Structured data mirrors exactly what's rendered, ordered by most
  // recently pushed first — keeps AI/search crawlers in sync with the
  // real, current state of the projects instead of stale cached copies.
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Proyek Rivan",
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    numberOfItems: projects.length,
    itemListElement: projects.slice(0, 20).map((p, i) => {
      const rawUrl = p.href || p.github || `${config.siteUrl}/projects`;
      return {
        "@type": "ListItem",
        position: i + 1,
        name: p.title,
        description: p.description || undefined,
        url: rawUrl.startsWith("/") ? `${config.siteUrl}${rawUrl}` : rawUrl,
      };
    }),
  };

  return (
    <>
      <Script
        id="json-ld-projects"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemListJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProjectList projects={projects} />
    </>
  );
}

export default function Projects() {
  return (
    <Suspense fallback={<Loading />}>
      <ProjectData />
    </Suspense>
  );
}
