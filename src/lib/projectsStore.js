import { Redis } from "@upstash/redis";
import { getPortfolioProjects, manualProjects } from "./data";
import { getProjects as getGithubProjects } from "./github";

/**
 * Penyimpanan project dinamis (ditambah lewat bot/API) di Upstash Redis.
 *
 * Seluruh project disimpan sebagai satu JSON array di key
 * `portfolio:projects`. Setiap item berbentuk:
 *
 * {
 *   slug, title, description, link, image, tags, featured,
 *   language, category, createdAt, updatedAt
 * }
 *
 * `link` = URL eksternal project (demo/repo, boleh kosong),
 * `image` = URL gambar http(s) atau path lokal "/..." (boleh kosong).
 * Halaman detailnya sendiri selalu di `/project/<slug>`.
 */

export const PROJECTS_REDIS_KEY = "portfolio:projects";
// Slug project bawaan (manual/GitHub/statis) yang disembunyikan lewat
// delkonten. Project bawaan tidak ada di Redis, jadi "hapus" = masuk
// daftar ini; daftar gabungan & halaman web melewatinya.
export const HIDDEN_PROJECTS_REDIS_KEY = "portfolio:projects:hidden";

// Slug yang tidak boleh dipakai project karena bentrok dengan route
// bawaan situs (folder di src/app + file di public/) atau kata sistem.
export const RESERVED_SLUGS = new Set([
  "about",
  "admin",
  "aiko",
  "api",
  "apple-icon",
  "apps",
  "assets",
  "auth",
  "blog",
  "bot",
  "calculator",
  "certificate",
  "certificates",
  "contact",
  "cv",
  "create",
  "dashboard",
  "delete",
  "edit",
  "favicon",
  "feed",
  "health",
  "help",
  "home",
  "icon",
  "index",
  "live2d",
  "llms",
  "login",
  "logout",
  "mail",
  "manifest",
  "new",
  "og-image",
  "privacy",
  "profile",
  "project",
  "projects",
  "public",
  "register",
  "robots",
  "root",
  "rss",
  "search",
  "sertifikat",
  "settings",
  "signin",
  "signup",
  "sitemap",
  "static",
  "status",
  "support",
  "terms",
  "webhook",
  "www",
]);

const LIMITS = {
  slug: 80,
  title: 120,
  description: 5000,
  url: 2048,
  tag: 40,
  tags: 10,
  label: 60, // language / category
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Error dengan kode + status HTTP supaya route API bisa memetakannya
 * langsung ke respons JSON tanpa menebak-nebak dari pesan.
 * code: "not_configured" | "validation" | "conflict" | "not_found" | "redis_error"
 */
export class ProjectsStoreError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = "ProjectsStoreError";
    this.code = code;
    this.status = status;
  }
}

function notConfiguredError() {
  return new ProjectsStoreError(
    "not_configured",
    "Redis belum dikonfigurasi: tidak ditemukan pasangan env REST Redis " +
      "(UPSTASH_REDIS_REST_URL/TOKEN atau KV_REST_API_URL/TOKEN) di server. " +
      "Cek daftar nama env di Vercel, kirim screenshot nama env-nya saja, jangan nilainya.",
    503,
  );
}

// Nama env REST Redis berbeda-beda tergantung cara pasangnya:
// - Upstash langsung / integrasi baru: UPSTASH_REDIS_REST_URL/TOKEN
// - Integrasi Vercel KV / Upstash lama: KV_REST_API_URL/TOKEN
// - Integrasi dengan prefix custom: <PREFIX>_KV_REST_API_URL/TOKEN atau
//   <PREFIX>_UPSTASH_REDIS_REST_URL/TOKEN
// REDIS_URL/KV_URL hanya dipakai bila isinya URL http(s) REST, bukan
// redis:// (client @upstash/redis bicara lewat REST, bukan protokol Redis).
const REDIS_ENV_PAIRS = [
  ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
  ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
  ["REDIS_REST_API_URL", "REDIS_REST_API_TOKEN"],
  ["UPSTASH_REDIS_URL", "UPSTASH_REDIS_TOKEN"],
  ["UPSTASH_URL", "UPSTASH_TOKEN"],
  ["REDIS_URL", "REDIS_TOKEN"],
  ["KV_URL", "KV_REST_API_TOKEN"],
];

const REDIS_ENV_SUFFIX_PAIRS = [
  ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
  ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
  ["REDIS_REST_API_URL", "REDIS_REST_API_TOKEN"],
];

function cleanEnvValue(value) {
  if (typeof value !== "string") return "";
  let cleaned = value.trim();
  // Jaga-jaga nilai env terisi dengan tanda kutip ikut terbawa.
  if (
    cleaned.length >= 2 &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function redisPairFrom(env, urlKey, tokenKey) {
  const url = cleanEnvValue(env[urlKey]);
  const token = cleanEnvValue(env[tokenKey]);
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
  } catch {
    return null;
  }
  return { url, token, urlKey, tokenKey };
}

/**
 * Cari pasangan env REST Redis dari semua alias umum, termasuk prefix
 * custom integrasi Vercel. Mengembalikan { url, token, urlKey, tokenKey }
 * atau null. Nilai token tidak pernah ditulis ke log/pesan error.
 */
export function resolveRedisEnv(env = process.env) {
  for (const [urlKey, tokenKey] of REDIS_ENV_PAIRS) {
    const pair = redisPairFrom(env, urlKey, tokenKey);
    if (pair) return pair;
  }

  // Prefix custom, mis. STORAGE_KV_REST_API_URL + STORAGE_KV_REST_API_TOKEN.
  const prefixedKeys = Object.keys(env)
    .filter((key) =>
      REDIS_ENV_SUFFIX_PAIRS.some(
        ([urlSuffix]) => key.length > urlSuffix.length && key.endsWith(`_${urlSuffix}`),
      ),
    )
    .sort();
  for (const urlKey of prefixedKeys) {
    for (const [urlSuffix, tokenSuffix] of REDIS_ENV_SUFFIX_PAIRS) {
      if (!urlKey.endsWith(`_${urlSuffix}`)) continue;
      const prefix = urlKey.slice(0, urlKey.length - urlSuffix.length);
      const pair = redisPairFrom(env, urlKey, `${prefix}${tokenSuffix}`);
      if (pair) return pair;
    }
  }

  return null;
}

let redisClient = null;
let redisClientKey = "";

export function isProjectsStoreConfigured() {
  return resolveRedisEnv() !== null;
}

export function getRedisClient() {
  const config = resolveRedisEnv();
  if (!config) throw notConfiguredError();
  const clientKey = `${config.urlKey}:${config.url}`;
  if (!redisClient || redisClientKey !== clientKey) {
    redisClient = new Redis({ url: config.url, token: config.token });
    redisClientKey = clientKey;
  }
  return redisClient;
}

/** "Kalkulator Luas Bangun Datar!" -> "kalkulator-luas-bangun-datar" */
export function slugify(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // buang diakritik hasil NFKD
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LIMITS.slug)
    .replace(/-+$/g, "");
}

export function validationError(message) {
  return new ProjectsStoreError("validation", message, 400);
}

export function cleanString(value, field, { required = false, max }) {
  if (value === undefined || value === null) {
    if (required) throw validationError(`Field "${field}" wajib diisi.`);
    return "";
  }
  if (typeof value !== "string") {
    throw validationError(`Field "${field}" harus berupa teks.`);
  }
  const trimmed = value.trim();
  if (required && !trimmed) {
    throw validationError(`Field "${field}" wajib diisi.`);
  }
  if (trimmed.length > max) {
    throw validationError(
      `Field "${field}" maksimal ${max} karakter (sekarang ${trimmed.length}).`,
    );
  }
  return trimmed;
}

export function cleanHttpUrl(value, field) {
  const url = cleanString(value, field, { max: LIMITS.url });
  if (!url) return "";
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw validationError(
      `Field "${field}" harus URL valid yang diawali http:// atau https://.`,
    );
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw validationError(
      `Field "${field}" hanya boleh memakai http:// atau https://.`,
    );
  }
  return parsed.toString();
}

export function cleanImage(value) {
  const image = cleanString(value, "image", { max: LIMITS.url });
  if (!image) return "";
  // Path lokal di public/, mis. "/projects/tugas.png" (bukan "//host/...").
  if (image.startsWith("/") && !image.startsWith("//")) {
    if (/[\s<>"']/.test(image)) {
      throw validationError('Field "image" mengandung karakter tidak valid.');
    }
    return image;
  }
  return cleanHttpUrl(image, "image");
}

function cleanTags(value) {
  if (value === undefined || value === null || value === "") return [];
  let raw;
  if (typeof value === "string") {
    raw = value.split(",");
  } else if (Array.isArray(value)) {
    raw = value;
  } else {
    throw validationError(
      'Field "tags" harus berupa array teks atau teks dipisah koma.',
    );
  }

  const seen = new Set();
  const tags = [];
  for (const item of raw) {
    if (typeof item !== "string") {
      throw validationError('Semua isi "tags" harus berupa teks.');
    }
    const tag = item.trim().replace(/^#+/, "").trim();
    if (!tag) continue;
    if (tag.length > LIMITS.tag) {
      throw validationError(
        `Setiap tag maksimal ${LIMITS.tag} karakter ("${tag.slice(0, 24)}…" terlalu panjang).`,
      );
    }
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  if (tags.length > LIMITS.tags) {
    throw validationError(`Maksimal ${LIMITS.tags} tags per project.`);
  }
  return tags;
}

function cleanFeatured(value) {
  if (value === undefined || value === null) return false;
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value === 0 || value === "0" || value === "false") return false;
  throw validationError('Field "featured" harus boolean (true/false).');
}

export function firstDefined(input, keys) {
  for (const key of keys) {
    if (input[key] !== undefined) return input[key];
  }
  return undefined;
}

/**
 * Validasi + normalisasi input project.
 *
 * `base` diisi saat update: field yang tidak dikirim dipertahankan dari
 * project lama, field yang dikirim (termasuk string kosong untuk
 * mengosongkan link/image) menimpa nilai lama.
 */
export function validateProjectInput(input, base = null) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("Data project harus berupa object JSON.");
  }

  const pick = (keys, baseValue) => {
    const value = firstDefined(input, keys);
    return value === undefined ? baseValue : value;
  };

  const title = cleanString(pick(["title", "name"], base?.title), "title", {
    required: true,
    max: LIMITS.title,
  });
  const description = cleanString(
    pick(["description", "desc"], base?.description),
    "description",
    { required: true, max: LIMITS.description },
  );

  // Slug: dari input bila ada, kalau kosong dibuat dari judul.
  // Saat update slug tidak boleh berubah (URL detail sudah terlanjur dibagi).
  const rawSlug = firstDefined(input, ["slug", "id"]);
  let slug;
  if (base) {
    slug = base.slug;
    if (rawSlug !== undefined && slugify(rawSlug) !== slug) {
      throw validationError(
        `Slug project yang sudah ada tidak bisa diubah ("${slug}"). Hapus dulu project-nya bila ingin ganti slug.`,
      );
    }
  } else {
    slug = slugify(
      typeof rawSlug === "string" && rawSlug.trim() ? rawSlug : title,
    );
    if (!slug || !SLUG_PATTERN.test(slug)) {
      throw validationError(
        'Slug tidak valid: hanya boleh huruf kecil, angka, dan tanda hubung (mis. "kalkulator-luas").',
      );
    }
    if (RESERVED_SLUGS.has(slug)) {
      throw validationError(
        `Slug "${slug}" dipakai route bawaan situs, pilih slug lain.`,
      );
    }
  }

  // "href" diterima sebagai alias link, kecuali href detail internal
  // ("/project/<slug>") yang mungkin terkirim balik dari respons GET.
  let rawLink = firstDefined(input, ["link", "url", "demo", "github"]);
  if (rawLink === undefined && typeof input.href === "string") {
    rawLink = input.href.startsWith("/project/") ? undefined : input.href;
  }
  const link = cleanHttpUrl(
    rawLink === undefined ? base?.link : rawLink,
    "link",
  );

  const image = cleanImage(
    pick(["image", "imageUrl", "thumbnail", "cover"], base?.image),
  );
  const tags = cleanTags(pick(["tags"], base?.tags));
  const featured = cleanFeatured(pick(["featured"], base?.featured));
  const language = cleanString(pick(["language"], base?.language), "language", {
    max: LIMITS.label,
  });
  const category = cleanString(pick(["category"], base?.category), "category", {
    max: LIMITS.label,
  });

  return { slug, title, description, link, image, tags, featured, language, category };
}

/** Normalisasi longgar untuk data yang sudah tersimpan di Redis. */
function normalizeStoredProject(raw) {
  if (!raw || typeof raw !== "object") return null;
  const slug = typeof raw.slug === "string" ? slugify(raw.slug) : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!slug || !title || RESERVED_SLUGS.has(slug)) return null;
  return {
    slug,
    title,
    description: typeof raw.description === "string" ? raw.description : "",
    link: typeof raw.link === "string" ? raw.link : "",
    image: typeof raw.image === "string" ? raw.image : "",
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((tag) => typeof tag === "string" && tag.trim())
      : [],
    featured: raw.featured === true,
    language: typeof raw.language === "string" ? raw.language : "",
    category: typeof raw.category === "string" ? raw.category : "",
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

/**
 * Baca satu key Redis sebagai JSON (dipakai juga contentStore.js untuk
 * sertifikat & CV). Mengembalikan null bila key kosong.
 */
export async function readRedisJson(key) {
  const redis = getRedisClient();
  let value;
  try {
    value = await redis.get(key);
  } catch (err) {
    console.error(`Redis read error (${key}):`, err);
    throw new ProjectsStoreError(
      "redis_error",
      "Gagal membaca data dari Redis. Coba lagi sebentar lagi.",
      502,
    );
  }
  if (value === null || value === undefined) return null;
  // Upstash otomatis mem-parse JSON, tapi jaga-jaga bila yang tersimpan
  // string JSON (mis. ditulis manual lewat redis-cli).
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }
  return value;
}

export async function writeRedisJson(key, value) {
  const redis = getRedisClient();
  try {
    await redis.set(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Redis write error (${key}):`, err);
    throw new ProjectsStoreError(
      "redis_error",
      "Gagal menyimpan data ke Redis. Coba lagi sebentar lagi.",
      502,
    );
  }
}

async function readProjects() {
  const value = await readRedisJson(PROJECTS_REDIS_KEY);
  if (!Array.isArray(value)) return [];
  return value.map(normalizeStoredProject).filter(Boolean);
}

async function writeProjects(projects) {
  await writeRedisJson(PROJECTS_REDIS_KEY, projects);
}

function sortNewestFirst(projects) {
  return [...projects].sort((a, b) => {
    const aTime = Date.parse(a.updatedAt || a.createdAt || "") || 0;
    const bTime = Date.parse(b.updatedAt || b.createdAt || "") || 0;
    return bTime - aTime;
  });
}

/** Semua project dinamis, terbaru dulu. */
export async function listProjects() {
  return sortNewestFirst(await readProjects());
}

/** Satu project berdasarkan slug, atau null bila tidak ada. */
export async function getProject(slug) {
  const cleanSlug = slugify(slug);
  if (!cleanSlug) return null;
  const projects = await readProjects();
  return projects.find((project) => project.slug === cleanSlug) || null;
}

/**
 * Buat project baru. Slug yang sudah dipakai -> error conflict (409),
 * kecuali `update: true` pada input, yang mengubahnya jadi upsert:
 * project lama diperbarui (field yang tidak dikirim dipertahankan).
 * Mengembalikan { project, created }.
 */
export async function createProject(input) {
  const wantsUpdate = input?.update === true;
  const projects = await readProjects();

  // Slug perlu diketahui dulu untuk cek bentrok sebelum validasi penuh,
  // supaya pesan conflict tidak tertutup error field lain.
  const candidateSlug = slugify(
    typeof firstDefined(input ?? {}, ["slug", "id"]) === "string" &&
      firstDefined(input ?? {}, ["slug", "id"]).trim()
      ? firstDefined(input ?? {}, ["slug", "id"])
      : firstDefined(input ?? {}, ["title", "name"]) || "",
  );
  const existingIndex = projects.findIndex(
    (project) => project.slug === candidateSlug,
  );

  if (existingIndex >= 0 && !wantsUpdate) {
    throw new ProjectsStoreError(
      "conflict",
      `Project dengan slug "${candidateSlug}" sudah ada. Kirim update:true bila ingin menimpanya.`,
      409,
    );
  }

  const now = new Date().toISOString();
  if (existingIndex >= 0) {
    const existing = projects[existingIndex];
    const project = {
      ...validateProjectInput(input, existing),
      createdAt: existing.createdAt || now,
      updatedAt: now,
    };
    projects[existingIndex] = project;
    await writeProjects(projects);
    return { project, created: false };
  }

  const project = {
    ...validateProjectInput(input),
    createdAt: now,
    updatedAt: now,
  };
  projects.push(project);
  await writeProjects(projects);
  return { project, created: true };
}

/** Perbarui project yang sudah ada; 404 bila slug tidak ditemukan. */
export async function updateProject(slug, input) {
  const projects = await readProjects();
  const index = projects.findIndex(
    (project) => project.slug === slugify(slug),
  );
  if (index < 0) {
    throw new ProjectsStoreError(
      "not_found",
      `Project dengan slug "${slugify(slug)}" tidak ditemukan.`,
      404,
    );
  }
  const existing = projects[index];
  const now = new Date().toISOString();
  const project = {
    ...validateProjectInput(input, existing),
    createdAt: existing.createdAt || now,
    updatedAt: now,
  };
  projects[index] = project;
  await writeProjects(projects);
  return project;
}

/** Slug project bawaan yang disembunyikan (array string). */
export async function listHiddenProjectSlugs() {
  const value = await readRedisJson(HIDDEN_PROJECTS_REDIS_KEY);
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((slug) => slugify(slug)).filter(Boolean))];
}

/**
 * Project bawaan yang tampil di web: manual + repo GitHub (atau daftar
 * statis cadangan bila GitHub kosong), persis sumber halaman /projects.
 * Dinormalisasi ke bentuk project API + penanda `source`.
 */
export async function listStaticProjects() {
  const githubProjects = await getGithubProjects().catch(() => []);
  const fromGithub = githubProjects.length > 0;
  return getPortfolioProjects(githubProjects).map((project) => {
    const isManual = manualProjects.includes(project);
    const slug = slugify(
      isManual || !fromGithub ? project.id || project.title : project.title,
    );
    return {
      slug,
      title: project.title,
      description: project.description || "",
      link: project.github || "",
      href: project.href || project.github || "",
      image: project.image || "",
      tags: Array.isArray(project.tags) ? project.tags : [],
      featured: project.featured === true,
      language: project.language || "",
      category: project.category || "",
      createdAt: project.createdAt || null,
      updatedAt: project.updatedAt || project.pushedAt || null,
      source: isManual ? "manual" : fromGithub ? "github" : "statis",
    };
  }).filter((project) => project.slug && project.title);
}

/**
 * Daftar gabungan yang sama dengan yang tampil di web: project bot
 * (Redis) di depan, lalu project bawaan yang belum tertimpa slug/judul
 * yang sama. Yang disembunyikan lewat delkonten dilewati.
 */
export async function listAllProjects() {
  const [dynamic, hidden, staticProjects] = await Promise.all([
    readProjects(),
    listHiddenProjectSlugs(),
    listStaticProjects(),
  ]);
  const hiddenSet = new Set(hidden);
  const dynamicProjects = sortNewestFirst(dynamic).map((project) => ({
    ...project,
    source: "bot",
  }));
  const dynamicSlugs = new Set(dynamicProjects.map((p) => p.slug));
  const dynamicTitles = new Set(
    dynamicProjects.map((p) => p.title.trim().toLowerCase()),
  );
  const rest = staticProjects.filter(
    (project) =>
      !hiddenSet.has(project.slug) &&
      !dynamicSlugs.has(project.slug) &&
      !dynamicTitles.has(project.title.trim().toLowerCase()),
  );
  return [...dynamicProjects, ...rest];
}

/**
 * Hapus project. Project bot dihapus dari Redis. Project bawaan
 * (manual/GitHub/statis) disembunyikan lewat daftar hidden di Redis,
 * jadi hilang dari web & daftar bot tanpa mengubah kode/repo.
 * Mengembalikan project terhapus (+ hidden:true untuk bawaan) atau null.
 */
export async function deleteProject(slug) {
  const cleanSlug = slugify(slug);
  const projects = await readProjects();
  const index = projects.findIndex((project) => project.slug === cleanSlug);
  if (index >= 0) {
    const [removed] = projects.splice(index, 1);
    await writeProjects(projects);
    return { ...removed, source: "bot" };
  }

  const [hidden, staticProjects] = await Promise.all([
    listHiddenProjectSlugs(),
    listStaticProjects(),
  ]);
  const target = staticProjects.find((project) => project.slug === cleanSlug);
  if (!target || hidden.includes(cleanSlug)) return null;
  await writeRedisJson(HIDDEN_PROJECTS_REDIS_KEY, [...hidden, cleanSlug]);
  return { ...target, hidden: true };
}
