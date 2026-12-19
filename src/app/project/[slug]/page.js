import Link from "next/link";
import { notFound } from "next/navigation";
import Script from "next/script";
import config from "@/lib/config";
import { getProject } from "@/lib/projectsStore";
import styles from "./page.module.css";

// Project dinamis bisa ditambah/diubah/dihapus kapan saja lewat API,
// jadi halaman detail selalu dirender segar dari Redis.
export const dynamic = "force-dynamic";

async function loadProject(slug) {
  try {
    return await getProject(slug);
  } catch (err) {
    // Redis belum dikonfigurasi / sedang gangguan: perlakukan seperti
    // project tidak ada daripada menampilkan halaman error.
    console.error("Gagal memuat project dinamis:", err);
    return null;
  }
}

function absoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return undefined;
  return pathOrUrl.startsWith("http")
    ? pathOrUrl
    : `${config.siteUrl}${pathOrUrl}`;
}

function truncate(text, max = 160) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = await loadProject(slug);

  if (!project) {
    return {
      title: "Project Tidak Ditemukan",
      description: "Project yang dicari tidak ditemukan atau sudah dihapus.",
      robots: { index: false, follow: false },
    };
  }

  const description = truncate(project.description);
  const url = `${config.siteUrl}/project/${project.slug}`;
  const image = absoluteUrl(project.image);

  return {
    title: `${project.title} — Project`,
    description,
    keywords: project.tags.length ? project.tags : undefined,
    alternates: { canonical: url },
    openGraph: {
      title: project.title,
      description,
      url,
      siteName: `Portofolio ${config.name}`,
      locale: "id_ID",
      type: "article",
      ...(image
        ? { images: [{ url: image, alt: `Tampilan ${project.title}` }] }
        : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: project.title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

function formatDate(isoDate) {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default async function ProjectDetailPage({ params }) {
  const { slug } = await params;
  const project = await loadProject(slug);
  if (!project) notFound();

  const url = `${config.siteUrl}/project/${project.slug}`;
  const label = project.category || project.language || project.tags[0];
  const paragraphs = project.description
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const createdLabel = formatDate(project.createdAt);
  const updatedLabel = formatDate(project.updatedAt);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: truncate(project.description, 300),
    url,
    ...(project.image ? { image: absoluteUrl(project.image) } : {}),
    ...(project.tags.length ? { keywords: project.tags.join(", ") } : {}),
    ...(project.createdAt ? { dateCreated: project.createdAt } : {}),
    ...(project.updatedAt ? { dateModified: project.updatedAt } : {}),
    author: { "@type": "Person", name: config.fullName, url: config.siteUrl },
  };

  return (
    <main className={styles.page}>
      <div className="container">
        <Script
          id={`json-ld-project-${project.slug}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />

        <Link href="/projects" className={styles.backLink}>
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          <span>Kembali ke Semua Proyek</span>
        </Link>

        <article className={styles.card}>
          <div className={styles.metaRow}>
            {label && <span className={styles.label}>{label}</span>}
            {project.featured && (
              <span className={styles.featuredBadge}>
                <i className="fa-solid fa-star" aria-hidden="true" /> Unggulan
              </span>
            )}
            {(createdLabel || updatedLabel) && (
              <span className={styles.date}>
                {updatedLabel && updatedLabel !== createdLabel
                  ? `Diperbarui ${updatedLabel}`
                  : createdLabel}
              </span>
            )}
          </div>

          <h1 className={styles.title}>{project.title}</h1>

          {project.image && (
            <div className={styles.preview}>
              {/* Gambar bisa dari host mana saja (diisi lewat bot), jadi
                  pakai <img> biasa, bukan next/image yang butuh
                  remotePatterns per hostname. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.image}
                alt={`Tampilan ${project.title}`}
                loading="lazy"
              />
            </div>
          )}

          <div className={styles.description}>
            {(paragraphs.length ? paragraphs : [project.description]).map(
              (paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ),
            )}
          </div>

          {project.tags.length > 0 && (
            <div className={styles.tags}>
              {project.tags.map((tag) => (
                <span key={tag} className={styles.tag}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className={styles.actions}>
            {project.link && (
              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.primaryButton}
              >
                <span>Buka Project</span>
                <i
                  className="fa-solid fa-arrow-up-right-from-square"
                  aria-hidden="true"
                />
              </a>
            )}
            <Link href="/projects" className={styles.secondaryButton}>
              Lihat Project Lain
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
