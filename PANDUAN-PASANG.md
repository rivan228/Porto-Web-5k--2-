# Panduan Pasang Konten Dinamis Portofolio

## 1. Website
Upload/extract isi zip ini ke root repo portofolio (timpa file yang sama), lalu commit/push ke branch production Vercel.

Di Vercel > Settings > Environment Variables isi:
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `PROJECT_API_TOKEN` (acak panjang, buat sendiri)

Lalu redeploy. Cek `https://rpan.biz.id/sertifikat` dan `https://rpan.biz.id/cv` terbuka.

## 2. Bot
Di `.env` panel bot tambahkan token yang sama:
`PROJECT_API_TOKEN=token_yang_sama_dengan_vercel`

Pasang plugin: reply file addproject.js ke bot dengan `.gantifile plugins/owner/addproject.js` (hot-reload).

## 3. Pakai
- `.addproject Nama | deskripsi | link | tag1,tag2`
- `.addsertifikat Nama | penerbit | 2026-12-19 | link`
- `.setcv Judul CV | ringkasan | link-file-cv`
- `.listkonten`
- `.delkonten project <slug>` / `.delkonten sertifikat <slug>`

Project baru langsung punya halaman `https://rpan.biz.id/project/<slug>` tanpa deploy ulang.
Token jangan dikirim di chat.
