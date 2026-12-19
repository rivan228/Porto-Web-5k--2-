import {
  cleanHttpUrl,
  cleanImage,
  cleanString,
  firstDefined,
  readRedisJson,
  validationError,
  writeRedisJson,
} from "@/lib/projectsStore";
import {
  defaultSiteSettings,
  mergeSiteSettings,
} from "@/lib/siteSettingsDefaults";

/**
 * Setting/konten website yang bisa diubah lewat bot, disimpan sebagai
 * satu object override di Upstash Redis key `portfolio:settings`.
 * Hanya field yang diubah yang disimpan; sisanya fallback ke
 * siteSettingsDefaults.js (config statis lama). Mengirim field kosong
 * ("") menghapus override field itu = kembali ke bawaan.
 */

export const SETTINGS_REDIS_KEY = "portfolio:settings";

const TEXT_LIMITS = {
  name: 80,
  fullName: 120,
  handle: 40,
  title: 160,
  description: 300,
  bio: 1000,
  aboutBio: 3000,
  role: 120,
  major: 160,
  focus: 300,
  interests: 300,
  location: 160,
  city: 80,
  heroBadge: 120,
  heroGreeting: 60,
  heroStatus: 120,
  skillEditingLabel: 80,
  skillCodingLabel: 80,
  rigIntro: 1000,
  ecosystemText: 1500,
  techIntro: 1000,
  simulatorTitle: 160,
  simulatorIntro: 1000,
  rigTitle: 160,
  ecosystemTitle: 160,
  techTitle: 160,
  journeyTitle: 160,
  journeyBadge: 80,
  ctaTitle: 160,
  ctaText: 1000,
  contactTitle: 120,
  contactIntro: 1500,
  contactStatus: 120,
  botTitle: 160,
  botDesc: 1500,
  footerText: 200,
};

const URL_FIELDS = ["github", "instagram", "whatsapp", "whatsappChannel", "telegram"];
const IMAGE_FIELDS = ["avatar", "banner", "logo"];
const NUMBER_FIELDS = {
  age: [1, 120],
  skillEditingLevel: [0, 100],
  skillCodingLevel: [0, 100],
};

// List teks sederhana: array string.
const STRING_LISTS = {
  heroPhrases: { maxItems: 10, maxLen: 80 },
  languages: { maxItems: 20, maxLen: 40 },
  tools: { maxItems: 20, maxLen: 40 },
};

// List object: field wajib + batas panjang per field.
const OBJECT_LISTS = {
  highlights: {
    maxItems: 12,
    fields: { label: 60, title: 120, desc: 500, icon: 60 },
    required: ["title"],
  },
  rigTools: {
    maxItems: 20,
    fields: { name: 80, tag: 80, desc: 600, icon: 300 },
    required: ["name"],
  },
  techStack: {
    maxItems: 40,
    fields: { name: 80, category: 60, desc: 600, icon: 60 },
    required: ["name"],
  },
  timeline: {
    maxItems: 30,
    fields: { period: 60, role: 160, org: 160, desc: 1500 },
    required: ["role"],
  },
  faqs: {
    maxItems: 30,
    fields: { question: 300, answer: 2000 },
    required: ["question", "answer"],
  },
  botSpecs: {
    maxItems: 12,
    fields: { icon: 60, label: 80, value: 160 },
    required: ["label", "value"],
  },
};

export const SETTING_FIELDS = Object.keys(defaultSiteSettings);

// Alias nama field yang diterima API (bot memakai nama Indonesia).
const FIELD_ALIASES = {
  nama: "name",
  namalengkap: "fullName",
  judul: "title",
  deskripsi: "description",
  tagline: "bio",
  tentang: "aboutBio",
  status: "role",
  umur: "age",
  jurusan: "major",
  pendidikan: "major",
  fokus: "focus",
  minat: "interests",
  foto: "avatar",
  lokasi: "location",
  kota: "city",
  aksen: "accent",
  saluran: "whatsappChannel",
  bahasa: "languages",
  alat: "tools",
  pengalaman: "timeline",
  perjalanan: "timeline",
  faq: "faqs",
  simulatorjudul: "simulatorTitle",
  simulatorintro: "simulatorIntro",
  rigjudul: "rigTitle",
  ekosistemjudul: "ecosystemTitle",
  techjudul: "techTitle",
  perjalananjudul: "journeyTitle",
  perjalananbadge: "journeyBadge",
  spesifikasi: "botSpecs",
};

function canonicalField(raw) {
  if (typeof raw !== "string") return "";
  const key = raw.trim();
  if (SETTING_FIELDS.includes(key)) return key;
  return FIELD_ALIASES[key.toLowerCase()] || "";
}

function cleanAccent(value) {
  const text = cleanString(value, "accent", { max: 7 });
  if (!text) return "";
  const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(text);
  if (!match) {
    throw validationError('Field "accent" harus warna hex, mis. "#6366f1" atau "#f59e0b".');
  }
  let hex = match[1].toLowerCase();
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  return `#${hex}`;
}

function cleanEmail(value) {
  let text = cleanString(value, "email", { max: 254 });
  if (!text) return "";
  text = text.replace(/^mailto:/i, "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    throw validationError('Field "email" harus alamat email valid, mis. "nama@contoh.com".');
  }
  return text;
}

// Sosial boleh dikirim sebagai username/nomor saja, diubah jadi URL.
function cleanSocialUrl(value, field) {
  const text = cleanString(value, field, { max: 2048 });
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return cleanHttpUrl(text, field);
  const handle = text.replace(/^@/, "").trim();
  if (field === "github" && /^[A-Za-z0-9-]{1,39}$/.test(handle)) {
    return `https://github.com/${handle}`;
  }
  if (field === "instagram" && /^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    return `https://instagram.com/${handle}`;
  }
  if (field === "telegram" && /^[A-Za-z0-9_]{3,32}$/.test(handle)) {
    return `https://t.me/${handle}`;
  }
  if (field === "whatsapp") {
    const digits = handle.replace(/[^\d]/g, "");
    if (/^\d{8,15}$/.test(digits)) return `https://wa.me/${digits}`;
  }
  throw validationError(
    `Field "${field}" harus URL http/https${field === "whatsapp" ? " atau nomor WhatsApp" : " atau username"} yang valid.`,
  );
}

function cleanStringList(value, field, { maxItems, maxLen }) {
  let raw;
  if (typeof value === "string") raw = value.split(",");
  else if (Array.isArray(value)) raw = value;
  else throw validationError(`Field "${field}" harus array teks atau teks dipisah koma.`);
  const items = [];
  for (const item of raw) {
    if (typeof item !== "string") {
      throw validationError(`Semua isi "${field}" harus berupa teks.`);
    }
    const text = item.trim();
    if (!text) continue;
    if (text.length > maxLen) {
      throw validationError(`Setiap isi "${field}" maksimal ${maxLen} karakter.`);
    }
    if (!items.includes(text)) items.push(text);
  }
  if (items.length > maxItems) {
    throw validationError(`Field "${field}" maksimal ${maxItems} item.`);
  }
  return items;
}

function cleanObjectList(value, field, spec) {
  if (!Array.isArray(value)) {
    throw validationError(`Field "${field}" harus array object.`);
  }
  if (value.length > spec.maxItems) {
    throw validationError(`Field "${field}" maksimal ${spec.maxItems} item.`);
  }
  return value.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw validationError(`Item ${index + 1} "${field}" harus object.`);
    }
    const clean = {};
    for (const [name, max] of Object.entries(spec.fields)) {
      clean[name] = cleanString(item[name], `${field}.${name}`, {
        required: spec.required.includes(name),
        max,
      });
    }
    // Icon rigTools boleh path lokal/URL gambar atau class Font Awesome.
    if (field === "rigTools" && clean.icon && !clean.icon.startsWith("fa")) {
      clean.icon = cleanImage(clean.icon);
    }
    return clean;
  });
}

function cleanFieldValue(field, value) {
  if (value === null || value === "") return ""; // kosong = reset field
  if (TEXT_LIMITS[field]) {
    return cleanString(value, field, { max: TEXT_LIMITS[field] });
  }
  if (IMAGE_FIELDS.includes(field)) return cleanImage(value);
  if (URL_FIELDS.includes(field)) return cleanSocialUrl(value, field);
  if (field === "email") return cleanEmail(value);
  if (field === "accent") return cleanAccent(value);
  if (NUMBER_FIELDS[field]) {
    const [min, max] = NUMBER_FIELDS[field];
    const num = typeof value === "string" ? Number(value) : value;
    if (!Number.isInteger(num) || num < min || num > max) {
      throw validationError(`Field "${field}" harus angka ${min}–${max}.`);
    }
    return num;
  }
  if (STRING_LISTS[field]) return cleanStringList(value, field, STRING_LISTS[field]);
  if (OBJECT_LISTS[field]) return cleanObjectList(value, field, OBJECT_LISTS[field]);
  throw validationError(`Field "${field}" tidak dikenal.`);
}

/** Override mentah dari Redis (hanya field yang pernah diubah). */
export async function getSettingsOverrides() {
  const value = await readRedisJson(SETTINGS_REDIS_KEY);
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const overrides = {};
  for (const field of SETTING_FIELDS) {
    if (value[field] !== undefined && value[field] !== "") {
      overrides[field] = value[field];
    }
  }
  if (typeof value.updatedAt === "string") overrides.updatedAt = value.updatedAt;
  return overrides;
}

/** Setting efektif (override + fallback bawaan). */
export async function getSiteSettings() {
  return mergeSiteSettings(await getSettingsOverrides());
}

/** Seperti getSiteSettings tapi tidak pernah throw (buat layout/metadata). */
export async function getSiteSettingsSafe() {
  try {
    return await getSiteSettings();
  } catch {
    return mergeSiteSettings(null);
  }
}

/**
 * Terapkan perubahan sebagian: { nama: "Rivan", accent: "#f59e0b", ... }
 * atau { field: "name", value: "Rivan" }. Field kosong = reset ke bawaan.
 * Mengembalikan { settings, overrides, changed }.
 */
export async function saveSiteSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("Data setting harus berupa object JSON.");
  }

  let patch = input;
  if (typeof input.field === "string" && "value" in input) {
    patch = { [input.field]: input.value };
  }

  const entries = Object.entries(patch).filter(
    ([key]) => key !== "updatedAt",
  );
  if (!entries.length) {
    throw validationError("Tidak ada field setting yang dikirim.");
  }

  const overrides = await getSettingsOverrides();
  delete overrides.updatedAt;
  const changed = [];

  for (const [rawField, rawValue] of entries) {
    const field = canonicalField(rawField);
    if (!field) {
      throw validationError(
        `Field "${rawField}" tidak dikenal. Field yang bisa diubah: ${SETTING_FIELDS.join(", ")}.`,
      );
    }
    const value = cleanFieldValue(field, rawValue);
    if (value === "" || (Array.isArray(value) && value.length === 0)) {
      delete overrides[field];
    } else {
      overrides[field] = value;
    }
    changed.push(field);
  }

  const now = new Date().toISOString();
  await writeRedisJson(SETTINGS_REDIS_KEY, { ...overrides, updatedAt: now });
  return {
    settings: mergeSiteSettings(overrides),
    overrides: { ...overrides, updatedAt: now },
    changed,
  };
}

/** Reset satu field (?field=name) atau semua override. */
export async function resetSiteSettings(rawField) {
  const overrides = await getSettingsOverrides();
  delete overrides.updatedAt;
  let changed;
  if (rawField) {
    const field = canonicalField(rawField);
    if (!field) {
      throw validationError(`Field "${rawField}" tidak dikenal.`);
    }
    delete overrides[field];
    changed = [field];
  } else {
    changed = Object.keys(overrides);
    for (const key of changed) delete overrides[key];
  }
  const now = new Date().toISOString();
  await writeRedisJson(SETTINGS_REDIS_KEY, { ...overrides, updatedAt: now });
  return {
    settings: mergeSiteSettings(overrides),
    overrides: { ...overrides, updatedAt: now },
    changed,
  };
}

export { firstDefined };
