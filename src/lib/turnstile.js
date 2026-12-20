// Verifikasi token Turnstile di server. Bila TURNSTILE_SECRET_KEY belum
// diisi, verifikasi dilewati agar form tetap jalan (deploy tes aman).
export async function verifyTurnstile(token, req) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, skipped: true };
  if (!token || typeof token !== "string") return { ok: false };
  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token);
    const ip = req?.headers?.get?.("cf-connecting-ip");
    if (ip) form.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: form,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: Boolean(data.success) };
  } catch {
    return { ok: false };
  }
}
