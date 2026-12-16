# Perjadin – Tahap 1: Fondasi

> **Rencana induk:** `docs/MASTERPLAN.md` · **Status & prompt lanjutan:** `docs/STATUS.md`

Next.js 15 (App Router) + TypeScript + Supabase + Google Drive (OAuth, tanpa login Google untuk petugas).
UI form/daftar dibangun di Tahap 2; folder ini berisi database, keamanan, upload foto, dan API dasar.

## 1. Supabase
1. Buat project di supabase.com (simpan password database; tidak dipakai aplikasi ini).
2. **SQL Editor** → jalankan berurutan: `supabase/migrations/0001_init.sql`, `0002_master_data_quota.sql`, lalu `supabase/seed.sql`.
   Migrasi sudah memuat `GRANT` ke `service_role` (wajib: sejak 30 Mei 2026 proyek baru tidak memberi hak otomatis pada tabel baru).
3. `SUPABASE_URL`: tombol **Connect** di dashboard (atau **Settings → API**), bentuk `https://<ref>.supabase.co`.
4. `SUPABASE_SECRET_KEY`: **Settings → API Keys → tab "Publishable and secret API keys"** → salin *secret key* (`sb_secret_...`).
   Bila tombol *Create new API keys* muncul, klik dulu (aman, kunci lama tetap jalan). Kunci ini rahasia: hanya di `.env.local` dan Vercel.
   Nama lama `SUPABASE_SERVICE_ROLE_KEY` (kunci `eyJ...`) masih diterima, tetapi Supabase menghentikannya di akhir 2026.
5. Admin awal: identifier `admin`, password `S3mangat` (wajib diganti saat login pertama).

## 2. Google Drive (akun Gmail biasa)
Service Account TIDAK bisa dipakai di Gmail biasa (kuota 0 byte), jadi dipakai OAuth milik akun Gmail Anda.
1. https://console.cloud.google.com → buat project baru → **APIs & Services → Library → Google Drive API → Enable**.
2. **Google Auth Platform → Get started**: nama aplikasi (bebas), email dukungan, **Audience: External**, email kontak → Create.
3. **Google Auth Platform → Audience → Publish app** (status *In production*). Jika dibiarkan *Testing*, izin dan refresh token kedaluwarsa tiap 7 hari.
   Layar "Google hasn't verified this app" yang mungkin muncul aman diabaikan untuk aplikasi milik sendiri (Advanced → lanjutkan).
4. **Google Auth Platform → Clients → Create client → Application type: Desktop app**. Salin Client ID & Client secret ke `.env.local`.
5. `npm run google:auth` → buka URL yang tampil, login dengan Gmail penyimpan foto, setujui akses Drive.
   Salin `GOOGLE_REFRESH_TOKEN` dan `GOOGLE_DRIVE_ROOT_FOLDER_ID` yang dicetak. **Lakukan langkah ini SETELAH langkah 3.**
   (Folder root dibuat oleh aplikasi; scope `drive.file` hanya melihat file/folder buatan aplikasi ini.)

Struktur folder otomatis: `Perjadin / {Tahun} / {Nama Kegiatan} / {YYYY-MM-DD} - {Nama Petugas}`.

## 3. Jalankan
```bash
cp .env.example .env.local   # isi semua nilai; SESSION_SECRET: node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
npm install
npm run check:setup          # memeriksa env, Supabase (tabel, hak akses, data awal, tulis/hapus) dan Google Drive (unggah/hapus uji)
npm run dev                  # hanya setelah check:setup menyatakan SIAP
```
`check:setup` tidak pernah mencetak rahasia (hanya awalan dan panjang), jadi hasilnya aman ditempel ke chat. Perlu Node ≥ 20.6.

## 4. Deploy Vercel
Import repo, masukkan semua variabel dari `.env.example` di *Environment Variables*, deploy.

## Endpoint yang tersedia
| Method & path | Fungsi | Akses |
|---|---|---|
| `POST /api/session` `{officerId, password?}` | Pilih nama (scope draft) / login password (scope full) | publik |
| `POST /api/session/password` | Ganti password sendiri | scope full |
| `POST /api/admin/officers/import` `{rows:[...]}` | Impor petugas (NIP/Kode Sobat, Nama, Status, Pangkat/Gol) | admin |
| `POST /api/admin/officers/[id]/password` | Admin set/reset password (kosong = password awal) | admin |
| `GET /api/reports/check-duplicate?officerId&date` | Peringatan dini laporan ganda | sesi |
| `POST /api/reports` `{officerId, activityId, reportDate, purposeId}` | Buat draft (kegiatan aktif, rentang tanggal, peserta, jatah, duplikat → 409) | sesi |
| `POST /api/reports/[id]/photos` (multipart `file`,`stopId`) | Unggah 1 foto ke Drive | pemilik/admin |
| `GET/DELETE /api/photos/[id]` | Tampilkan (proxy) / hapus foto | pemilik/admin |

## Catatan penting
- **Batas Vercel**: body request ±4,5 MB → klien harus mengompres foto (±1600 px, JPEG ~0,75) dan mengunggah satu per satu.
- **Kuota Drive**: Gmail gratis 15 GB dibagi dengan Gmail/Photos. Foto terkompres ±0,3–0,5 MB.
- **RLS**: semua tabel deny-all untuk anon/authenticated; seluruh akses lewat server (service role). Saat nanti memakai Supabase Auth, tambahkan policy per peran dan isi `officers.auth_user_id`.
- Endpoint pembuatan draft tanpa password terbuka untuk siapa pun yang memilih nama. Itu keputusan sementara; aktifkan `auth.require_password_for_create` di `app_settings` bila perlu.
