const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');

const port = parseInt(process.env.SERVER_PORT || process.env.PORT || '3000', 10);
const hostname = '0.0.0.0';

// Check if production build exists (.next)
const hasBuild = fs.existsSync('.next/BUILD_ID') || fs.existsSync('.next/server');
const dev = process.env.NODE_ENV === 'development' || !hasBuild;

console.log(`[Pterodactyl] Memulai server portofolio di 0.0.0.0:${port} (mode: ${dev ? 'development' : 'production'})...`);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('[Pterodactyl] Error request:', err);
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  }).listen(port, hostname, (err) => {
    if (err) throw err;
    console.log(`[Pterodactyl] Server BERHASIL BERJALAN!`);
    console.log(`[Pterodactyl] Listening pada port: ${port}`);
  });
}).catch((err) => {
  console.error('[Pterodactyl] Gagal menjalankan server:', err);
  process.exit(1);
});
