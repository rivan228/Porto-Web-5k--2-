import config from "@/lib/config";
import {
  checkApiToken,
  handleStoreError,
  jsonResponse,
  readJsonBody,
} from "@/lib/apiHelpers";
import { getCv, saveCv } from "@/lib/contentStore";

// API CV/profil dinamis:
//   GET  /api/cv  -> publik, CV tersimpan (cv: null bila belum diisi)
//   POST /api/cv  -> token, simpan/timpa CV
//                    { title?, summary?, link } — field yang tidak
//                    dikirim dipertahankan dari CV lama.
// Token sama dengan /api/projects (env PROJECT_API_TOKEN). Data di
// Upstash Redis key portfolio:cv. Halaman tampilnya /cv.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toPublicCv(cv) {
  if (!cv) return null;
  return { ...cv, pageUrl: `${config.siteUrl}/cv` };
}

export async function GET() {
  try {
    const cv = await getCv();
    return jsonResponse({ success: true, cv: toPublicCv(cv) });
  } catch (err) {
    return handleStoreError(err, "GET /api/cv");
  }
}

export async function POST(req) {
  const authError = checkApiToken(req);
  if (authError) return authError;

  const { body, error } = await readJsonBody(req);
  if (error) return error;

  try {
    const { cv, created } = await saveCv(body);
    return jsonResponse(
      { success: true, created, updated: !created, cv: toPublicCv(cv) },
      created ? 201 : 200,
    );
  } catch (err) {
    return handleStoreError(err, "POST /api/cv");
  }
}
