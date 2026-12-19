import Link from "next/link";
import config from "@/lib/config";
import { listCertificates } from "@/lib/contentStore";
import styles from "./page.module.css";

// Sertifikat ditambah/diubah lewat bot/API, jadi selalu render segar.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sertifikat — Pencapaian & Pelatihan",
  description:
    "Daftar sertifikat dan pencapaian Rivan dari pelatihan, kursus, dan kegiatan yang pernah diikuti.",
  alternates: { canonical: `${config.siteUrl}/sertifikat` },
  openGraph: {
    title: "Sertifikat — Pencapaian & Pelatihan",
    description:
      "Daftar sertifikat dan pencapaian Rivan dari pelatihan, kursus, dan kegiatan yang pernah diikuti.",
    url: `${config.siteUrl}/sertifikat`,
    siteName: `Portofolio ${config.name}`,
    locale: "id_ID",
    type: "website",
  },
};

function formatDate(dateString) {
  if (!dateString) return null;
  const date = new Date(`${dateString}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export default async function SertifikatPage() {
  let certificates = [];
  try {
    certificates = await listCertificates();
  } catch (err) {
    // Redis belum dikonfigurasi / gangguan: tampilkan keadaan kosong.
    console.error("Gagal memuat sertifikat:", err);
  }

  return (
    <main className={styles.page}>
      <div className="container">
        <div className={styles.header}>
          <p className="section-label">Sertifikat</p>
          <h1 className="section-title">Pencapaian &amp; pelatihan.</h1>
          <p className="section-description">
            Sertifikat dari pelatihan, kursus, dan kegiatan yang pernah
            diikuti.
          </p>
        </div>

        {certificates.length === 0 ? (
          <div className={styles.empty}>
            <i className="fa-solid fa-award" aria-hidden="true" />
            <h2>Belum ada sertifikat yang ditampilkan.</h2>
            <p>
              Sertifikat yang ditambahkan akan muncul di halaman ini. Lihat
              juga <Link href="/projects">project</Link> dan{" "}
              <Link href="/cv">CV</Link> saya.
            </p>
          </div>
        ) : (
          <div className={styles.grid}>
            {certificates.map((certificate) => {
              const dateLabel = formatDate(certificate.date);
              const card = (
                <>
                  {certificate.image && (
                    <div className={styles.preview}>
                      {/* Gambar bisa dari host mana saja (diisi lewat bot). */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={certificate.image}
                        alt={`Sertifikat ${certificate.title}`}
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className={styles.metaRow}>
                    <span className={styles.issuer}>
                      <i className="fa-solid fa-award" aria-hidden="true" />{" "}
                      {certificate.issuer}
                    </span>
                    {dateLabel && (
                      <span className={styles.date}>{dateLabel}</span>
                    )}
                  </div>
                  <h2 className={styles.title}>{certificate.title}</h2>
                  {certificate.description && (
                    <p className={styles.description}>
                      {certificate.description}
                    </p>
                  )}
                  {certificate.link && (
                    <span className={styles.linkBadge}>
                      Lihat Sertifikat ↗
                    </span>
                  )}
                </>
              );

              return certificate.link ? (
                <a
                  key={certificate.slug}
                  href={certificate.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.card} ${styles.linkedCard}`}
                >
                  {card}
                </a>
              ) : (
                <article key={certificate.slug} className={styles.card}>
                  {card}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
