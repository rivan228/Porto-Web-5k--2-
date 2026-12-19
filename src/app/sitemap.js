import config from "@/lib/config";
import { listProjects } from "@/lib/projectsStore";

// Selalu segar supaya project dinamis yang baru ditambah langsung masuk.
export const dynamic = "force-dynamic";

export default async function sitemap() {
  const now = new Date();

  const routes = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" },
    { path: "/projects", priority: 0.9, changeFrequency: "daily" },
    { path: "/sertifikat", priority: 0.7, changeFrequency: "monthly" },
    { path: "/cv", priority: 0.7, changeFrequency: "monthly" },
    { path: "/bot", priority: 0.8, changeFrequency: "weekly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  ];

  const staticEntries = routes.map((route) => ({
    url: `${config.siteUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Halaman detail project dinamis ikut didaftarkan; bila Redis belum
  // dikonfigurasi/gangguan, sitemap tetap keluar dengan route statis.
  let projectEntries = [];
  try {
    const projects = await listProjects();
    projectEntries = projects.map((project) => ({
      url: `${config.siteUrl}/project/${project.slug}`,
      lastModified: project.updatedAt
        ? new Date(project.updatedAt)
        : now,
      changeFrequency: "monthly",
      priority: 0.6,
    }));
  } catch {
    projectEntries = [];
  }

  return [...staticEntries, ...projectEntries];
}
