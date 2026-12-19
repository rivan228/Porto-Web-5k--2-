import {
  ProjectsStoreError,
  RESERVED_SLUGS,
  cleanHttpUrl,
  cleanImage,
  cleanString,
  firstDefined,
  readRedisJson,
  slugify,
  validationError,
  writeRedisJson,
} from "@/lib/projectsStore";

/**
 * Konten dinamis selain project, disimpan di Upstash Redis:
 *
 * - Sertifikat: JSON array di key `portfolio:certificates`, item
 *   { slug, title, issuer, date, description, link, image,
 *     createdAt, updatedAt }
 *   (`date` format YYYY-MM-DD; link/image boleh kosong)
 * - CV/profil: satu object di key `portfolio:cv`,
 *   { title, summary, link, createdAt, updatedAt }
 */

export const CERTIFICATES_REDIS_KEY = "portfolio:certificates";
export const CV_REDIS_KEY = "portfolio:cv";

const LIMITS = {
  title: 160,
  issuer: 120,
  description: 1000,
  summary: 2000,
};

/**
 * Normalisasi tanggal ke YYYY-MM-DD. Menerima "2026-12-19",
 * "19-12-2026", "19/12/2026", dan ISO datetime. Kosong -> "".
 */
export function cleanDate(value, field = "date") {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") {
    throw validationError(`Field "${field}" harus teks tanggal, mis. "2026-12-19".`);
  }
  const text = value.trim();
  let year, month, day;
  let match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(text);
  if (match) {
    [, year, month, day] = match;
  } else if ((match = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(text))) {
    [, day, month, year] = match;
  } else {
    throw validationError(
      `Field "${field}" tidak valid, pakai format YYYY-MM-DD (mis. "2026-12-19").`,
    );
  }

  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const date = new Date(Date.UTC(y, m - 1, d));
  const isRealDate =
    y >= 1900 &&
    y <= 2100 &&
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d;
  if (!isRealDate) {
    throw validationError(`Field "${field}" bukan tanggal yang nyata: "${text}".`);
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${y}-${pad(m)}-${pad(d)}`;
}

// ---------------------------------------------------------------------------
// Sertifikat
// ---------------------------------------------------------------------------

export function validateCertificateInput(input, base = null) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("Data sertifikat harus berupa object JSON.");
  }
  const pick = (keys, baseValue) => {
    const value = firstDefined(input, keys);
    return value === undefined ? baseValue : value;
  };

  const title = cleanString(pick(["title", "name", "nama", "judul"], base?.title), "title", {
    required: true,
    max: LIMITS.title,
  });
  const issuer = cleanString(
    pick(["issuer", "penerbit", "issuedBy", "organization"], base?.issuer),
    "issuer",
    { required: true, max: LIMITS.issuer },
  );
  const date = cleanDate(pick(["date", "tanggal", "issuedAt", "dateIssued"], base?.date));
  const description = cleanString(
    pick(["description", "desc", "deskripsi"], base?.description),
    "description",
    { max: LIMITS.description },
  );
  const link = cleanHttpUrl(pick(["link", "url"], base?.link), "link");
  const image = cleanImage(
    pick(["image", "gambar", "imageUrl", "thumbnail"], base?.image),
  );

  const rawSlug = firstDefined(input, ["slug", "id"]);
  let slug;
  if (base) {
    slug = base.slug;
    if (rawSlug !== undefined && slugify(rawSlug) !== slug) {
      throw validationError(
        `Slug sertifikat yang sudah ada tidak bisa diubah ("${slug}"). Hapus dulu sertifikatnya bila ingin ganti slug.`,
      );
    }
  } else {
    slug = slugify(
      typeof rawSlug === "string" && rawSlug.trim() ? rawSlug : title,
    );
    if (!slug) {
      throw validationError(
        'Slug tidak valid: hanya boleh huruf kecil, angka, dan tanda hubung (mis. "sertifikat-dicoding").',
      );
    }
    if (RESERVED_SLUGS.has(slug)) {
      throw validationError(
        `Slug "${slug}" dipakai route bawaan situs, pilih slug lain.`,
      );
    }
  }

  return { slug, title, issuer, date, description, link, image };
}

function normalizeStoredCertificate(raw) {
  if (!raw || typeof raw !== "object") return null;
  const slug = typeof raw.slug === "string" ? slugify(raw.slug) : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!slug || !title) return null;
  return {
    slug,
    title,
    issuer: typeof raw.issuer === "string" ? raw.issuer : "",
    date: typeof raw.date === "string" ? raw.date : "",
    description: typeof raw.description === "string" ? raw.description : "",
    link: typeof raw.link === "string" ? raw.link : "",
    image: typeof raw.image === "string" ? raw.image : "",
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

async function readCertificates() {
  const value = await readRedisJson(CERTIFICATES_REDIS_KEY);
  if (!Array.isArray(value)) return [];
  return value.map(normalizeStoredCertificate).filter(Boolean);
}

/** Semua sertifikat, tanggal terbit terbaru dulu (tanpa tanggal di akhir). */
export async function listCertificates() {
  const certificates = await readCertificates();
  return certificates.sort((a, b) => {
    const byDate = (b.date || "").localeCompare(a.date || "");
    if (byDate !== 0) return byDate;
    return (b.updatedAt || b.createdAt || "").localeCompare(
      a.updatedAt || a.createdAt || "",
    );
  });
}

/**
 * Buat sertifikat baru. Slug bentrok -> conflict (409), kecuali
 * `update: true` pada input (upsert, field tak terkirim dipertahankan).
 * Mengembalikan { certificate, created }.
 */
export async function createCertificate(input) {
  const wantsUpdate = input?.update === true;
  const certificates = await readCertificates();

  const rawSlug = firstDefined(input ?? {}, ["slug", "id"]);
  const candidateSlug = slugify(
    typeof rawSlug === "string" && rawSlug.trim()
      ? rawSlug
      : firstDefined(input ?? {}, ["title", "name", "nama", "judul"]) || "",
  );
  const existingIndex = certificates.findIndex(
    (certificate) => certificate.slug === candidateSlug,
  );

  if (existingIndex >= 0 && !wantsUpdate) {
    throw new ProjectsStoreError(
      "conflict",
      `Sertifikat dengan slug "${candidateSlug}" sudah ada. Kirim update:true bila ingin menimpanya.`,
      409,
    );
  }

  const now = new Date().toISOString();
  if (existingIndex >= 0) {
    const existing = certificates[existingIndex];
    const certificate = {
      ...validateCertificateInput(input, existing),
      createdAt: existing.createdAt || now,
      updatedAt: now,
    };
    certificates[existingIndex] = certificate;
    await writeRedisJson(CERTIFICATES_REDIS_KEY, certificates);
    return { certificate, created: false };
  }

  const certificate = {
    ...validateCertificateInput(input),
    createdAt: now,
    updatedAt: now,
  };
  certificates.push(certificate);
  await writeRedisJson(CERTIFICATES_REDIS_KEY, certificates);
  return { certificate, created: true };
}

/** Hapus sertifikat; mengembalikan yang terhapus atau null. */
export async function deleteCertificate(slug) {
  const cleanSlug = slugify(slug);
  const certificates = await readCertificates();
  const index = certificates.findIndex(
    (certificate) => certificate.slug === cleanSlug,
  );
  if (index < 0) return null;
  const [removed] = certificates.splice(index, 1);
  await writeRedisJson(CERTIFICATES_REDIS_KEY, certificates);
  return removed;
}

// ---------------------------------------------------------------------------
// CV / profil
// ---------------------------------------------------------------------------

function normalizeStoredCv(raw) {
  if (!raw || typeof raw !== "object") return null;
  const link = typeof raw.link === "string" ? raw.link : "";
  if (!link) return null;
  return {
    title: typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim()
      : "Curriculum Vitae",
    summary: typeof raw.summary === "string" ? raw.summary : "",
    link,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

/** CV yang tersimpan, atau null bila belum pernah diisi. */
export async function getCv() {
  return normalizeStoredCv(await readRedisJson(CV_REDIS_KEY));
}

/**
 * Simpan/timpa CV. Field yang tidak dikirim dipertahankan dari CV lama
 * (jadi bot bisa mengubah ringkasan saja tanpa mengirim ulang link);
 * pada pengisian pertama link file CV wajib ada.
 */
export async function saveCv(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("Data CV harus berupa object JSON.");
  }
  const existing = await getCv();
  const pick = (keys, baseValue) => {
    const value = firstDefined(input, keys);
    return value === undefined ? baseValue : value;
  };

  const title =
    cleanString(pick(["title", "judul", "name", "nama"], existing?.title), "title", {
      max: LIMITS.title,
    }) || "Curriculum Vitae";
  const summary = cleanString(
    pick(["summary", "ringkasan", "description", "desc"], existing?.summary),
    "summary",
    { max: LIMITS.summary },
  );
  const link = cleanHttpUrl(
    pick(["link", "url", "file", "fileUrl", "cvUrl"], existing?.link),
    "link",
  );
  if (!link) {
    throw validationError(
      'Field "link" (URL file CV, http/https) wajib diisi.',
    );
  }

  const now = new Date().toISOString();
  const cv = {
    title,
    summary,
    link,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  await writeRedisJson(CV_REDIS_KEY, cv);
  return { cv, created: !existing };
}
