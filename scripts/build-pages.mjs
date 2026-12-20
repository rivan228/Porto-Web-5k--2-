// Build output untuk Cloudflare Pages (Git integration), advanced mode.
// Hasil: pages-dist/ berisi aset statis OpenNext + _worker.js (bundle
// Wrangler, termasuk stub import WASM yoga/resvg) + file .wasm-nya +
// _routes.json. Di Pages, _worker.js menangani semua request; aset
// disajikan worker lewat binding ASSETS.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = (name) =>
  path.join(root, "node_modules", ".bin", process.platform === "win32" ? `${name}.cmd` : name);
const run = (cmd, args) =>
  execFileSync(cmd, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });

// 1) Build OpenNext -> .open-next/worker.js + .open-next/assets
run(bin("opennextjs-cloudflare"), ["build"]);

// 2) Bundle worker jadi satu file (+ .wasm) via Wrangler dry-run.
// wrangler.jsonc di root adalah konfigurasi Pages, jadi dry-run bundle
// memakai konfigurasi Worker sementara yang dibuat di sini.
const bundleDir = path.join(root, ".pages-bundle");
fs.rmSync(bundleDir, { recursive: true, force: true });
fs.mkdirSync(bundleDir, { recursive: true });
const workerConfig = path.join(bundleDir, "wrangler.worker.jsonc");
fs.writeFileSync(
  workerConfig,
  JSON.stringify(
    {
      name: "porto-rpan-git",
      main: "../.open-next/worker.js",
      compatibility_date: "2025-09-01",
      compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"],
      assets: { directory: "../.open-next/assets", binding: "ASSETS" },
      services: [{ binding: "WORKER_SELF_REFERENCE", service: "porto-rpan-git" }],
    },
    null,
    2,
  ) + "\n",
);
run(bin("wrangler"), ["deploy", "--dry-run", "--config", workerConfig, "--outdir", bundleDir]);

// 3) Susun pages-dist: aset dulu, lalu worker + wasm menimpa bila bentrok
const outDir = path.join(root, "pages-dist");
fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(path.join(root, ".open-next", "assets"), outDir, { recursive: true });
fs.copyFileSync(path.join(bundleDir, "worker.js"), path.join(outDir, "_worker.js"));
for (const file of fs.readdirSync(bundleDir)) {
  if (file.endsWith(".wasm")) {
    fs.copyFileSync(path.join(bundleDir, file), path.join(outDir, file));
  }
}
fs.rmSync(bundleDir, { recursive: true, force: true });

// 4) Semua rute lewat worker; aset statis Next tidak perlu invokasi
fs.writeFileSync(
  path.join(outDir, "_routes.json"),
  JSON.stringify(
    { version: 1, include: ["/*"], exclude: ["/_next/static/*"] },
    null,
    2,
  ) + "\n",
);

const workerKb = Math.round(fs.statSync(path.join(outDir, "_worker.js")).size / 1024);
console.log(`pages-dist siap: _worker.js ${workerKb} KiB + aset OpenNext + _routes.json`);
