# Panduan Pasang Konten Dinamis + Setting Website

## Website (sekali saja)
1. Kirim `porto-konten-dinamis-v2.zip` ke bot, reply `.ghpush rivan228/Porto-Web-5k--2-`, cek preview, `.ghpush confirm`. Vercel deploy sendiri dari `main`.
2. Env Vercel (tidak ada env baru): `PROJECT_API_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. Kalau Upstash sudah ada buat rate limiter, jangan ditimpa.
3. Refresh website. Setting baru dari bot tampil tanpa deploy ulang; metadata/judul tab mengikuti setting dengan jeda cache halaman statis maksimal ±1 menit.

## Plugin bot (folder portofolio)
1. Extract `plugin-portofolio.zip` ke root bot, atau `.gantifile plugins/portofolio/portofolio.js`. Hot-reload.
2. Hapus/rename `plugins/owner/addproject.js` lama jadi `addproject.js.bak` supaya command tidak bentrok (semua command lama pindah ke folder portofolio).
3. `.env` panel: `PROJECT_API_TOKEN` sama persis dengan Vercel.

## Command utama
- `.setsite nama Rivan` · `.setsite bio ...` · `.setsite role ...` · `.setsite avatar <url>` · `.setsite github rivan228` · `.setsite instagram @...` · `.setsite whatsapp 628...` · `.setsite email ...` · `.setsite lokasi ...` · `.setsite aksen #f59e0b`
- `.siteinfo` / `.siteinfo skill` / `.siteinfo pengalaman` / `.siteinfo kontak`
- `.addskill Nama | kategori | deskripsi | icon` · `.delskill <nomor/nama>`
- `.addpengalaman periode | jabatan | tempat | deskripsi`
- `.addpendidikan periode | judul | institusi | deskripsi`
- `.addlayanan judul | deskripsi | label | icon` · `.addfaq pertanyaan | jawaban`
- `.addproject ...` · `.addsertifikat ...` · `.setcv ...` (seperti sebelumnya)
- `.resetsite nama` reset satu field · `.resetsite semua` reset semua setting ke bawaan

## Backup — apa saja yang ke-backup
- `.backupkonten`: file JSON isi Redis saja (project, sertifikat, CV, setting site termasuk skills/pengalaman/FAQ). Restore reply JSON itu `.restorekonten` → `.restorekonten confirm`.
- `.backuppribadi`: zip RAHASIA seluruh panel bot apa adanya (.env, config, database, session, semua plugin/src/case/data/assets) + `konten-website.json`; dibuang hanya sampah (node_modules, .npm/cache/tmp/log, backup zip lama, file temp). Split per ±40 MB bila besar. `--nosession` bila session tidak mau ikut.
- `.backupsc` bot: script bot saja, TIDAK mencakup .env dan TIDAK mencakup isi Redis website.
- Repo website aman di GitHub. Env Vercel/panel tidak ikut backup mana pun selain `.backuppribadi` (.env panel); env Vercel catat manual di tempat aman.
- Restore script dari backup pribadi: extract semua bagian zip ke panel, `npm install`, jalankan bot. Konten website restore terpisah dari `konten-website.json` di dalam zip.
