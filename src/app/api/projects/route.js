import config from "@/lib/config";
import {
  checkApiToken,
  errorResponse,
  handleStoreError,
  jsonResponse,
  readJsonBody,
} from "@/lib/apiHelpers";
import {
  createProject,
  deleteProject,
  listAllProjects,
  listProjects,
} from "@/lib/projectsStore";

// API project dinamis:
//   GET    /api/projects            -> publik, daftar project
//   POST   /api/projects            -> token, buat project
//                                      (update:true = timpa bila slug ada)
//   DELETE /api/projects?slug=...   -> token, hapus project
// Token: header "x-project-token" atau "Authorization: Bearer <token>",
// dibandingkan dengan env PROJECT_API_TOKEN. Data di Upstash Redis key
// portfolio:projects (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bentuk publik satu project: data tersimpan + alamat halaman detailnya. */
function toPublicProject(project) {
  const href = project.href || `/project/${project.slug}`;
  return {
    ...project,
    id: project.slug,
    href,
    url: href.startsWith("/") ? `${config.siteUrl}${href}` : href,
  };
}

// GET mengembalikan daftar gabungan yang sama dengan halaman /projects
// (bot + manual + GitHub/statis, masing-masing ada penanda `source`).
// ?dynamic=1 membatasi ke project bot saja (dipakai featured beranda).
export async function GET(req) {
  try {
    const dynamicOnly =
      new URL(req.url).searchParams.get("dynamic") === "1";
    const projects = dynamicOnly
      ? (await listProjects()).map((p) => ({ ...p, source: "bot" }))
      : await listAllProjects();
    return jsonResponse({
      success: true,
      count: projects.length,
      projects: projects.map(toPublicProject),
    });
  } catch (err) {
    return handleStoreError(err, "GET /api/projects");
  }
}

export async function POST(req) {
  const authError = checkApiToken(req);
  if (authError) return authError;

  const { body, error } = await readJsonBody(req);
  if (error) return error;

  try {
    const { project, created } = await createProject(body);
    return jsonResponse(
      {
        success: true,
        created,
        updated: !created,
        project: toPublicProject(project),
      },
      created ? 201 : 200,
    );
  } catch (err) {
    return handleStoreError(err, "POST /api/projects");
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
      'Slug project wajib diisi, mis. DELETE /api/projects?slug=nama-project atau body JSON {"slug":"nama-project"}.',
    );
  }

  try {
    const removed = await deleteProject(slug);
    if (!removed) {
      return errorResponse(
        404,
        "not_found",
        `Project dengan slug "${slug.trim()}" tidak ditemukan.`,
      );
    }
    return jsonResponse({
      success: true,
      deleted: removed.slug,
      hidden: removed.hidden === true,
      source: removed.source || "bot",
      message: removed.hidden
        ? "Project bawaan disembunyikan dari web & daftar bot (kode/repo aslinya tidak dihapus)."
        : "Project dihapus.",
      project: toPublicProject(removed),
    });
  } catch (err) {
    return handleStoreError(err, "DELETE /api/projects");
  }
}
