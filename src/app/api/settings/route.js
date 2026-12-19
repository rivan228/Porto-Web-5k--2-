import {
  checkApiToken,
  handleStoreError,
  jsonResponse,
  readJsonBody,
} from "@/lib/apiHelpers";
import {
  SETTING_FIELDS,
  getSettingsOverrides,
  getSiteSettings,
  resetSiteSettings,
  saveSiteSettings,
} from "@/lib/siteSettings";
import { defaultSiteSettings } from "@/lib/siteSettingsDefaults";

// API setting/konten website (diubah lewat bot):
//   GET    /api/settings            -> publik, setting efektif + override
//   POST   /api/settings            -> token, ubah sebagian field
//                                      { name: "Rivan", accent: "#f59e0b" }
//                                      atau { field: "name", value: "Rivan" }
//                                      field kosong "" = reset ke bawaan
//   DELETE /api/settings?field=name -> token, reset satu field
//   DELETE /api/settings            -> token, reset semua ke bawaan
// Token sama dengan /api/projects (env PROJECT_API_TOKEN).
// Data override di Upstash Redis key portfolio:settings.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, overrides] = await Promise.all([
      getSiteSettings(),
      getSettingsOverrides(),
    ]);
    return jsonResponse({
      success: true,
      settings,
      overrides,
      defaults: defaultSiteSettings,
      fields: SETTING_FIELDS,
    });
  } catch (err) {
    return handleStoreError(err, "GET /api/settings");
  }
}

export async function POST(req) {
  const authError = checkApiToken(req);
  if (authError) return authError;

  const { body, error } = await readJsonBody(req);
  if (error) return error;

  try {
    const result = await saveSiteSettings(body);
    return jsonResponse({ success: true, ...result });
  } catch (err) {
    return handleStoreError(err, "POST /api/settings");
  }
}

export async function DELETE(req) {
  const authError = checkApiToken(req);
  if (authError) return authError;

  try {
    const field = new URL(req.url).searchParams.get("field") || "";
    const result = await resetSiteSettings(field);
    return jsonResponse({ success: true, ...result });
  } catch (err) {
    return handleStoreError(err, "DELETE /api/settings");
  }
}
