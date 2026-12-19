import { motion } from "framer-motion";
import Image from "next/image";
import styles from "./ProjectCard.module.css";
import { chipColorFor } from "@/lib/chipColor";

export default function ProjectCard({ project, index = 0 }) {
  const num = String(index + 1).padStart(2, "0");
  const href = project.href || project.github;
  // Halaman detail project dinamis dibuka di tab yang sama; link lain
  // (GitHub, preview statis) tetap di tab baru seperti sebelumnya.
  const isInternalDetail =
    typeof href === "string" && href.startsWith("/project/");
  const label =
    project.category ||
    (project.language !== "Unknown" ? project.language : null);
  const Card = href ? motion.a : motion.div;

  return (
    <Card
      {...(href
        ? {
            href,
            ...(isInternalDetail
              ? {}
              : { target: "_blank", rel: "noopener noreferrer" }),
          }
        : {})}
      className={`${styles.card} ${href ? styles.linkedCard : ""}`}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {project.image && (
        <div className={styles.preview}>
          {project.image.startsWith("http") ? (
            // Gambar project dinamis bisa dari host mana saja; next/image
            // menolak hostname yang belum didaftarkan di remotePatterns.
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={project.image}
              alt={project.imageAlt || `Tampilan ${project.title}`}
              loading="lazy"
            />
          ) : (
            <Image
              src={project.image}
              alt={project.imageAlt || `Tampilan ${project.title}`}
              fill
              sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
            />
          )}
        </div>
      )}
      <div className={styles.topBar}>
        <span className={styles.number}>{num}</span>
        {label && (
          <span
            className={styles.languageBox}
            style={{
              "--chip-color": chipColorFor(label),
            }}
          >
            {label}
          </span>
        )}
      </div>
      <div className={styles.header}>
        <h3 className={styles.title}>{project.title}</h3>
        {href && <span className={styles.arrow}>↗</span>}
      </div>
      <p className={styles.description}>{project.description}</p>
      <div className={styles.footer}>
        <div className={styles.tags}>
          {(project.tags || []).map((tag) => (
            <span key={tag} className={styles.tag}>
              {tag}
            </span>
          ))}
        </div>

        <div className={styles.stats}>
          {href && (
            <span className={styles.previewBadge}>
              {isInternalDetail ? "Lihat Detail →" : "Buka Preview ↗"}
            </span>
          )}
          {project.stars > 0 && (
              <span>
                <i className="fa-solid fa-star" aria-hidden="true" />
                {project.stars}
              </span>
            )}
            {project.forks > 0 && (
              <span>
                <i className="fa-solid fa-code-branch" aria-hidden="true" />
                {project.forks}
              </span>
            )}
          </div>
      </div>
    </Card>
  );
}
