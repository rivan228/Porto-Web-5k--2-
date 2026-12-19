import config from "@/lib/config";
import {
  checkApiToken,
  errorResponse,
  handleStoreError,
  jsonResponse,
  readJsonBody,
} from "@/lib/apiHelpers";
import {
  createCertificate,
  deleteCertificate,
  listCertificates,
} from "@/lib/contentStore";

// API sertifikat dinamis:
//   GET    /api/certificates           -> publik, daftar sertifikat
//   POST   /api/certificates           -> token, buat sertifikat
//                                         (update:true = timpa bila slug ada)
//   DELETE /api/certificates?slug=...  -> token, hapus sertifikat
// Token sama dengan /api/projects (env PROJECT_API_TOKEN). Data di
// Upstash Redis key portfolio:certificates. Halaman tampilnya /sertifikat.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toPublicCertificate(certificate) {
  return {
    ...certificate,
    id: certificate.slug,
    pageUrl: `${config.siteUrl}/sertifikat`,
  };
}

export async function GET() {
  try {
    const certificates = await listCertificates();
    return jsonResponse({
      success: true,
      count: certificates.length,
      certificates: certificates.map(toPublicCertificate),
    });
  } catch (err) {
    return handleStoreError(err, "GET /api/certificates");
  }
}

export async function POST(req) {
  const authError = checkApiToken(req);
  if (authError) return authError;

  const { body, error } = await readJsonBody(req);
  if (error) return error;

  try {
    const { certificate, created } = await createCertificate(body);
    return jsonResponse(
      {
        success: true,
        created,
        updated: !created,
        certificate: toPublicCertificate(certificate),
      },
      created ? 201 : 200,
    );
  } catch (err) {
    return handleStoreError(err, "POST /api/certificates");
  }
}

export async function DELETE(req) {
  const authError = checkApiToken(req);
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  let slug = searchParams.get("slug") || searchParams.get("id") || "";

  if (!slug) {
    const { body, error } = await readJsonBody(req, { optional: true });
    if (error) return error;
    slug = body.slug || body.id || "";
  }

  if (typeof slug !== "string" || !slug.trim()) {
    return errorResponse(
      400,
      "validation",
      'Slug sertifikat wajib diisi, mis. DELETE /api/certificates?slug=nama-sertifikat atau body JSON {"slug":"nama-sertifikat"}.',
    );
  }

  try {
    const removed = await deleteCertificate(slug);
    if (!removed) {
      return errorResponse(
        404,
        "not_found",
        `Sertifikat dengan slug "${slug.trim()}" tidak ditemukan.`,
      );
    }
    return jsonResponse({
      success: true,
      deleted: removed.slug,
      certificate: toPublicCertificate(removed),
    });
  } catch (err) {
    return handleStoreError(err, "DELETE /api/certificates");
  }
}
