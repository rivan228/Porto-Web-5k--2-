/**
 * Favicon dinamis dari setting website (diubah lewat bot):
 * logo -> avatar -> file statis di public/.
 *
 * Dipakai bersama oleh metadata `icons` dan tag <link> manual di
 * layout.js supaya keduanya selalu menunjuk gambar yang sama.
 */

const IMAGE_TYPES = {
  ico: "image/x-icon",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
  bmp: "image/bmp",
};

// Ekstensi yang jelas bukan gambar: jangan dipakai jadi favicon,
// lanjut ke kandidat berikutnya (mis. logo terisi video).
const NON_IMAGE_EXTENSIONS = new Set([
  "mp4", "webm", "mov", "mkv", "avi",
  "mp3", "ogg", "opus", "wav", "m4a", "aac", "flac",
  "pdf", "zip", "rar", "7z", "apk", "txt", "json", "html", "htm",
]);

export const STATIC_FAVICON = {
  url: "/favicon.ico",
  type: "image/x-icon",
  dynamic: false,
};

export const STATIC_APPLE_ICON = {
  url: "/apple-touch-icon.png",
  type: "image/png",
  sizes: "180x180",
};

function extensionOf(url) {
  const path = url.split(/[?#]/, 1)[0];
  const match = /\.([a-z0-9]+)$/i.exec(path);
  return match ? match[1].toLowerCase() : "";
}

function cleanCandidate(value) {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url || /[\s<>"']/.test(url)) return null;

  const isLocalPath = url.startsWith("/") && !url.startsWith("//");
  if (!isLocalPath) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return null;
      }
    } catch {
      return null;
    }
  }

  const ext = extensionOf(url);
  if (NON_IMAGE_EXTENSIONS.has(ext)) return null;
  // Tanpa ekstensi tetap diterima (mis. URL avatar GitHub / CDN),
  // browser menentukan formatnya dari isi file.
  return { url, type: IMAGE_TYPES[ext] || undefined, dynamic: true };
}

/** Favicon efektif: settings.logo, fallback settings.avatar, lalu statis. */
export function resolveSiteFavicon(site) {
  return (
    cleanCandidate(site?.logo) ||
    cleanCandidate(site?.avatar) ||
    STATIC_FAVICON
  );
}

/**
 * Apple touch icon: gambar dinamis hanya bila format raster yang
 * didukung iOS; svg/ico/tanpa ekstensi jatuh ke file statis.
 */
export function resolveAppleIcon(favicon) {
  const rasterTypes = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
  if (favicon?.dynamic && rasterTypes.includes(favicon.type)) {
    return { url: favicon.url, type: favicon.type, sizes: "any" };
  }
  return STATIC_APPLE_ICON;
}

/** Object `icons` untuk metadata Next, konsisten dengan tag <link>. */
export function faviconMetadata(site) {
  const favicon = resolveSiteFavicon(site);
  const apple = resolveAppleIcon(favicon);

  if (!favicon.dynamic) {
    return {
      icon: [
        { url: "/favicon.ico", type: "image/x-icon", sizes: "any" },
        { url: "/icon.png", type: "image/png", sizes: "32x32" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [STATIC_APPLE_ICON],
      shortcut: "/favicon.ico",
    };
  }

  // Dinamis: jangan sertakan ikon statis pesaing, browser bisa
  // memilih png statis 32x32 dan favicon bot tidak pernah tampil.
  // Bila gambar dinamis gagal dimuat, browser tetap meminta
  // /favicon.ico bawaan dari public/ sebagai cadangan.
  return {
    icon: [
      {
        url: favicon.url,
        ...(favicon.type ? { type: favicon.type } : {}),
        sizes: "any",
      },
    ],
    apple: [apple],
    shortcut: favicon.url,
  };
}
