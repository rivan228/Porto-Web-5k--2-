import Link from "next/link";
import config from "@/lib/config";
import { getCv } from "@/lib/contentStore";
import styles from "./page.module.css";

// CV diubah lewat bot/API, jadi selalu render segar dari Redis.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "CV — Curriculum Vitae",
  description:
    "Curriculum Vitae Rivan: ringkasan profil, pengalaman, dan tautan unduh file CV terbaru.",
  alternates: { canonical: `${config.siteUrl}/cv` },
  openGraph: {
    title: "CV — Curriculum Vitae",
    description:
      "Curriculum Vitae Rivan: ringkasan profil dan tautan unduh file CV terbaru.",
    url: `${config.siteUrl}/cv`,
    siteName: `Portofolio ${config.name}`,
    locale: "id_ID",
    type: "profile",
  },
};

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

export default async function CvPage() {
  let cv = null;
  try {
    cv = await getCv();
  } catch (err) {
    // Redis belum dikonfigurasi / gangguan: tampilkan keadaan kosong.
    console.error("Gagal memuat CV:", err);
  }

  const paragraphs = (cv?.summary || "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const updatedLabel = formatDate(cv?.updatedAt);

  return (
    <main className={styles.page}>
      <div className="container">
        <div className={styles.header}>
          <p className="section-label">CV</p>
          <h1 className="section-title">Curriculum vitae.</h1>
          <p className="section-description">
            Ringkasan profil dan file CV terbaru yang bisa dilihat atau
            diunduh.
          </p>
        </div>

        {!cv ? (
          <div className={styles.empty}>
            <i className="fa-solid fa-file-lines" aria-hidden="true" />
            <h2>CV belum ditambahkan.</h2>
            <p>
              File CV belum tersedia di halaman ini. Sementara itu, lihat{" "}
              <Link href="/projects">project</Link>,{" "}
              <Link href="/sertifikat">sertifikat</Link>, atau profil di{" "}
              <Link href="/about">halaman About</Link>.
            </p>
          </div>
        ) : (
          <article className={styles.card}>
            <div className={styles.metaRow}>
              <span className={styles.label}>
                <i className="fa-solid fa-file-lines" aria-hidden="true" /> CV
              </span>
              {updatedLabel && (
                <span className={styles.date}>
                  Terakhir diperbarui {updatedLabel}
                </span>
              )}
            </div>

            <h2 className={styles.title}>{cv.title}</h2>

            {paragraphs.length > 0 && (
              <div className={styles.summary}>
                {paragraphs.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            )}

            <div className={styles.actions}>
              <a
                href={cv.link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.primaryButton}
              >
                <i className="fa-solid fa-eye" aria-hidden="true" />
                <span>Lihat CV</span>
              </a>
              <a
                href={cv.link}
                download
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryButton}
              >
                <i className="fa-solid fa-download" aria-hidden="true" />
                <span>Unduh CV</span>
              </a>
              <Link href="/sertifikat" className={styles.secondaryButton}>
                Lihat Sertifikat
              </Link>
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
