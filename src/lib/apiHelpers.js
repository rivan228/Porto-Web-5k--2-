import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { ProjectsStoreError } from "@/lib/projectsStore";

/**
 * Helper bersama route API konten dinamis (/api/projects,
 * /api/certificates, /api/cv): respons JSON, cek token, baca body.
 * GET publik; tulis (POST/DELETE) wajib token PROJECT_API_TOKEN lewat
 * header "x-project-token" atau "Authorization: Bearer <token>".
 */

const MAX_BODY_BYTES = 64_000;

export function jsonResponse(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function errorResponse(status, code, message) {
  return jsonResponse({ success: false, code, error: message }, status);
}

/**
 * Cek token request terhadap env PROJECT_API_TOKEN.
 * Mengembalikan null bila lolos, atau NextResponse error bila tidak.
 */
export function checkApiToken(req) {
  const expected = process.env.PROJECT_API_TOKEN;
  if (!expected) {
    return errorResponse(
      503,
      "token_not_configured",
      "PROJECT_API_TOKEN belum dikonfigurasi di server, jadi konten belum bisa ditambah/diubah lewat API.",
    );
  }

  const headerToken = req.headers.get("x-project-token");
  const authorization = req.headers.get("authorization") || "";
  const bearerToken = /^Bearer\s+(.+)$/i.exec(authorization)?.[1];
  const provided = (headerToken || bearerToken || "").trim();

  if (!provided) {
    return errorResponse(
      401,
      "unauthorized",
      "Token tidak ada. Kirim header x-project-token atau Authorization: Bearer <token>.",
    );
  }

  // Hash dulu supaya panjang token tidak bocor dan timingSafeEqual
  // selalu membandingkan buffer dengan panjang yang sama.
  const providedHash = createHash("sha256").update(provided).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  if (!timingSafeEqual(providedHash, expectedHash)) {
    return errorResponse(401, "unauthorized", "Token tidak valid.");
  }
  return null;
}

/** Baca body JSON; mengembalikan { body } atau { error: NextResponse }. */
export async function readJsonBody(req, { optional = false } = {}) {
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return { error: errorResponse(413, "too_large", "Body request terlalu besar.") };
  }
  const text = await req.text().catch(() => "");
  if (!text.trim()) {
    if (optional) return { body: {} };
    return {
      error: errorResponse(400, "invalid_json", "Body request kosong, kirim JSON datanya."),
    };
  }
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return {
        error: errorResponse(400, "invalid_json", "Body request harus berupa object JSON."),
      };
    }
    return { body };
  } catch {
    return {
      error: errorResponse(400, "invalid_json", "Body request bukan JSON yang valid."),
    };
  }
}

/** Petakan error store ke respons JSON; error lain jadi 500 generik. */
export function handleStoreError(err, action) {
  if (err instanceof ProjectsStoreError) {
    return errorResponse(err.status, err.code, err.message);
  }
  console.error(`Content API error (${action}):`, err);
  return errorResponse(
    500,
    "server_error",
    "Terjadi kesalahan di server. Coba lagi sebentar lagi.",
  );
}
