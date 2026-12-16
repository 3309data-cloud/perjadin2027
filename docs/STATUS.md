# STATUS – Perjadin (dokumen hidup, perbarui tiap akhir sesi)

## Prompt lanjutan (salin ke sesi/chat baru, lalu unggah zip proyek terbaru)
```
Lanjutkan proyek Perjadin (Next.js 15 + Supabase + Google Drive, Vercel).
Baca HANYA: docs/STATUS.md, bagian docs/MASTERPLAN.md yang dirujuk WP berikutnya, dan file yang tercantum di kolom "Baca/Sentuh" WP itu. Jangan membaca seluruh kode.
Kerjakan: <WP-x.y> saja.
Patuhi Keputusan (D-xx), Aturan Bisnis (R-xx), Kontrak API (§7), Standar & DoD (§12). Jika harus menyimpang: berhenti, tanyakan, lalu catat di STATUS.md §Log.
Hemat token: edit file (jangan tulis ulang utuh), jawaban ringkas, jangan refactor di luar WP.
Akhiri dengan: tsc/build lolos → perbarui STATUS.md → zip proyek.
```

## Posisi saat ini
- **Selesai:** Fase 1 (WP-1.1 – 1.6) **WP-2.1** (dasar UI), **WP-2.2** (fondasi klien–server) dan **WP-2.3** (masuk & ganti password) **WP-3.1** (kelola petugas) dan **peran Ketua Tim** (fondasi izin). Skema 0001+0002 diuji di Postgres in-memory (PGlite): aturan duplikat, view jatah, RLS semua tabel OK. `tsc` & `next build` lolos.
- **Berikutnya (urutan disarankan):** WP-3.2 + WP-3.3 (master tujuan & wilayah; mirip, bisa satu sesi) → 3.4 … lihat tabel §11 MASTERPLAN.
- **Belum diuji terhadap layanan nyata:** Supabase sungguhan, OAuth Google Drive, Vercel (perlu kredensial pengguna).

## Checklist setup oleh pemilik (sekali) — langkah rinci: `README.md` §1–§2
- [ ] Supabase: jalankan `0001_init.sql`, `0002_master_data_quota.sql`, `0003_ketua_tim_role.sql`, `seed.sql` (sudah memuat GRANT ke service_role). **0003 wajib** (peran baru + created_by + kode desa unik)
- [ ] `SUPABASE_URL` + `SUPABASE_SECRET_KEY` (`sb_secret_...`) dari dashboard
- [ ] Google Cloud: Drive API → Google Auth Platform (External) → **Publish app** → Desktop client → `npm run google:auth` (urutan penting)
- [ ] `.env.local` dan Vercel Env terisi (lihat `.env.example`)
- [ ] `npm run check:setup` → **SIAP ✔** (tempel hasilnya ke chat bila ada ✗; aman, tanpa rahasia)
- [ ] Login admin pertama (`admin` / `S3mangat`) lalu ganti password

## Peta file kunci (agar tak perlu menelusuri)
| Area | File |
|---|---|
| Skema | `supabase/migrations/0001_init.sql`, `0002_master_data_quota.sql`, `seed.sql` |
| Env/HTTP | `src/lib/env.ts`, `src/lib/http.ts` (`HttpError`, `fail`) |
| DB | `src/lib/supabase/admin.ts` (`db()`, `getSetting`, `audit`) |
| Auth | `src/lib/auth/password.ts`, `src/lib/auth/session.ts` (`requireSession`) |
| Drive | `src/lib/drive/index.ts` (`ensureReportFolder`, `uploadPhoto`, `deleteDriveFile`, `openDriveFile`) |
| Laporan | `src/lib/reports/service.ts` (`createDraftReport`, `assertCanModify`, `findActiveReport`) |
| Impor petugas | `src/lib/officers/import.ts` (client+server-safe) |
| API | `src/app/api/{session,session/password,admin/officers/import,admin/officers/[id]/password,reports,reports/check-duplicate,reports/[id]/photos,photos/[id]}/route.ts` |
| Skrip | `scripts/google-auth.mjs`, `scripts/check-setup.mjs` (pemeriksa setup; fungsi `checkEnv/classifyDb/classifyDrive` bisa diuji terpisah) |
| Klien–server | `src/lib/case.ts`, `src/lib/client/{api,endpoints}.ts`, `src/lib/schemas/*`, `src/lib/db/types.ts`, `src/lib/auth/{token,redirect}.ts`, `src/middleware.ts`, `src/components/ui/Toast.tsx` |
| UI | `src/app/globals.css` (token), `src/app/layout.tsx`, `src/components/ui/*`, `src/components/layout/*`, `src/app/ui-kit/*` (galeri dev) |

## Desain UI (hasil WP-2.1) – patuhi di WP berikutnya
- **Tailwind v4** (`@theme` di `src/app/globals.css`). Token: warna `ground surface ink ink-soft line line-strong primary(-strong/-soft) ok warn danger(+ -soft)`, radius `rounded-control` (8px) & `rounded-surface` (14px), ukuran teks `text-title` & `text-heading`. Jangan memakai warna/hex di luar token.
- **Huruf:** Atkinson Hyperlegible (lokal via `@fontsource`, tanpa Google Fonts). Angka tabular. Nol bercoret itu disengaja (keterbacaan NIP).
- **Prinsip:** target sentuh ≥ 44px (input/tombol utama 48px), teks input 16px (cegah zoom iOS), fokus 3px terlihat, kalimat sentence case (tanpa HURUF KAPITAL pada label), warna selalu disertai teks.
- **Komponen** (`@/components/ui`): `Button Input Select Textarea Card Badge Alert Progress Stepper Table Dialog EmptyState Spinner cn`. `className` dari luar hanya untuk tata letak (tanpa tailwind-merge). **Toast** menyusul di WP-2.2.
- **Progress** = pita ukur bersegmen (jatah ≤ 12 → ruas; biru berjalan, hijau tuntas, merah melebihi). Pakai ini untuk semua tampilan jatah.
- **Kerangka:** `PetugasShell` (satu kolom, `footer` = bilah aksi bawah, aman area iPhone) dan `AdminShell` (sidebar ≥ lg, laci di HP; menu di `components/layout/nav.ts`).
- **Galeri** `/ui-kit`, `/ui-kit/petugas`, `/ui-kit/admin` hanya di mode dev (404 di produksi) → acuan visual; hapus folder `src/app/ui-kit` bila tak diperlukan.
- **Catatan desain:** di HP, `Table` menggulir ke samping sehingga kolom progres terpotong → untuk Monitoring (WP-7.1) tampilkan sebagai daftar kartu di layar sempit.
- Uji WP-2.1: tanpa scroll horizontal di 360px, dialog (Esc & ketuk latar), laci menu, stepper, kontras WCAG AA (teks ≥ 5:1, tepi kontrol 4,4:1), build produksi OK.

## Konvensi klien–server (hasil WP-2.2) – patuhi di WP berikutnya
- **Respons sukses selalu lewat `ok(data, status?)`** (`lib/http.ts`): kunci camelCase otomatis; isi kolom jsonb `data/config/value/details/payload` TIDAK diubah. Error lewat `fail(e)` → `{error:{code,message,issues?,...extra}}`. Jangan memakai `NextResponse.json` langsung di route.
- **Skema zod bersama** di `lib/schemas/*` (body/query) + tipe respons di `lib/schemas/dto.ts`. Route mengimpor skema dari sana, tidak mendefinisikan sendiri. `ymd` menolak tanggal yang tak ada di kalender.
- **Klien:** UI memanggil fungsi bertipe di `lib/client/endpoints.ts` (`sessionApi`, `reportsApi`, `photosApi`, `adminApi`), bukan `fetch` mentah. Endpoint baru → tambah fungsi + tipe dto di sana. `api()` mengubah semua kegagalan jadi `ApiError` berpesan Indonesia; GET dicoba ulang 2× (jaringan/timeout/502-504), POST tidak. 413 non-JSON dari Vercel → `too_large`. `setUnauthenticatedHandler()` didaftarkan di WP-2.3.
- **Pembacaan DB wajib `ensureOk(await db()...)`** (`lib/supabase/admin.ts`): gangguan DB → 503 `db_unavailable`, bukan "tidak ditemukan". Jangan mengabaikan `error`. `getSetting` ikut melempar (agar flag keamanan tak turun ke default saat DB gangguan).
- **Tipe DB** `lib/db/types.ts` (baris snake_case; `PublicOfficer` = satu-satunya bentuk petugas yang boleh keluar ke klien). Perbarui bersama setiap migrasi. Klien supabase sengaja tidak memakai generik `Database` (terlalu rapuh dibuat manual) — cast di batas service.
- **Penjaga halaman** `src/middleware.ts`: `/admin/**` wajib admin+scope full; `/beranda`, `/laporan/**` wajib sesi apa pun; selain itu redirect ke `/?next=…` (`&reason=admin`). API tetap dijaga `requireSession`. Token: `lib/auth/token.ts` (aman Edge). Saat memakai `next` di halaman login WAJIB lewat `safeNextPath()` (`lib/auth/redirect.ts`, cegah open-redirect). Bila kelak upgrade Next ke v16, periksa perubahan nama `middleware` → `proxy`.
- **Toast:** `ToastProvider` sudah di `layout.tsx`; pakai `const toast = useToast()` → `toast.success/info/warn(msg)`, `toast.error(e, fallback?)` (ApiError → pesannya; selain itu fallback, detail teknis tak bocor). Maks 3, pesan sama tak ditumpuk. Di dalam `<Dialog>` toast otomatis dirender di dalam dialog (dokumen luar `inert` saat modal terbuka).
- **Uji WP-2.2:** camelize + klien API (14 skenario, server tiruan), tanggal kalender & `safeNextPath`, toast di browser (muncul/hilang/maks 3/dedup/di dalam dialog/✕ bisa diklik), penjaga halaman dengan JWT asli (admin/petugas × full/draft, salah tanda tangan, kedaluwarsa, peran asing), pipeline API (401/403/422/503) di build produksi.

## Alur masuk (hasil WP-2.3) – patuhi di WP berikutnya
- **Halaman `/`**: petugas mencari nama (min. 2 huruf; nama atau awal NIP/Kode) → pilih → (password opsional). Tanpa password = scope `draft`; dengan password = `full`. Admin TIDAK ada di daftar publik: tautan "Masuk sebagai admin" (ketik identifier + password; selalu wajib password). Nama terakhir diingat di perangkat (localStorage, bisa dilupakan).
- **Password awal wajib diganti (ditegakkan server):** sesi `full` dari akun `must_change_password` membawa klaim `mcp`; middleware memaksa semua halaman ke `/ganti-password`, dan `requireSession()` menolak API (403 `password_change_required`) kecuali `allowMustChange`. Setelah ganti, sesi diterbitkan ulang tanpa klaim itu. Sesi `draft` tidak terkena (tidak memakai password).
- **Penjaga ganda:** middleware (cookie sah?) + layout `(petugas)`/`(admin)/admin` memakai `getCurrentOfficer()` (akun masih aktif di DB?). Halaman server baru di grup itu otomatis terjaga; ambil data petugas lewat `getCurrentOfficer()`.
- **Tujuan setelah masuk:** `next` (lewat `safeNextPath`) bila sesuai peran; petugas tak pernah dibawa ke `/admin`. Pesan alasan: `?reason=admin|expired|password`.
- **Keamanan:** pesan galat identik untuk NIP tak dikenal vs password salah (jalur admin); `dummyVerify` menyamakan waktu respons; kunci akun 15 menit setelah 5 salah (password benar pun ditolak saat terkunci).
- **Pemakaian:** komponen halaman petugas yang butuh bilah aksi bawah memakai `<StickyActions>` (di `components/layout`), bukan prop `footer`.
- **Halaman sementara:** `/beranda` & `/admin/dashboard` hanya placeholder (diganti WP-4.3 / WP-7.2). Ada `not-found.tsx` & `error.tsx` global.

## Pola halaman admin (hasil WP-3.1) – tiru di WP-3.2, 3.3, 3.4, 5.1
- **Daftar server-side:** `GET /api/admin/<x>?q&filter…&page&pageSize` → `{items,total,page,pageSize,…}`; pakai `.select(cols,{count:"exact"}).range()`; pencarian lewat `sanitizeSearch` (`lib/officers/search.ts`, pindahkan ke `lib/` umum bila dipakai domain lain). DTO dipetakan eksplisit di server (`lib/officers/admin.ts` → `toAdminDto`): kolom sensitif tak pernah ikut.
- **Pola UI** (`components/admin/OfficersManager.tsx`): judul + tombol aksi; Card filter (cari berpenunda 300 ms, dropdown; di HP filter lanjutan dilipat); daftar = **kartu di HP + tabel ≥ sm** (keduanya ada di DOM, satu disembunyikan CSS → di tes pakai `rows().first.get_by_text` atau filter visible); paginasi "Menampilkan a–b dari n"; `EmptyState` beda untuk "tak cocok filter" vs "belum ada data"; dialog `OfficerFormDialog` (tambah/ubah) & konfirmasi aksi merusak; setelah mutasi → `reload()` + toast.
- **Komponen baru:** `Checkbox`, `Select placeholder={false}` (untuk filter yang punya opsi "Semua" sendiri — jangan membuat dua opsi bernilai kosong), `Dialog size="lg"`.
- **Impor berkas** (`ImportOfficersDialog` + `lib/client/read-officer-file.ts`): baca CSV (PapaParse; pemisah `, ; tab` otomatis; BOM dibuang) / XLSX (`read-excel-file` v9 `readSheet`; BUKAN paket `xlsx` — versi npm-nya lama & rentan) di BROWSER, dimuat malas; kirim baris mentah dengan `dryRun:true` → pratinjau (baru/diperbarui/tak berubah/galat per baris) → impor sungguhan. **Baris kosong di tengah dipertahankan** agar "Baris N" = nomor baris di Excel; yang di ujung dipangkas. Server memecah `.in()` per 100 (URL gateway) dan insert per 500. NIP angka 18 digit rusak oleh Excel → ditolak dengan saran format Teks. `.xls` tidak didukung (pesan jelas). Maks 3.000 baris.
- **Keamanan:** `requireSession({admin:true})` kini **memeriksa DB** (admin yang diturunkan/dinonaktifkan kehilangan akses API seketika, bukan setelah cookie habis). Tak boleh: menonaktifkan/menurunkan diri sendiri (`self_modification`); menghapus admin aktif terakhir (`last_admin`). Impor/ubah tak menyentuh password/peran/aktif petugas yang sudah ada. Reset password → password awal + wajib ganti + kunci akun dibuka.
- **Foto (keputusan pengguna):** kuota Drive aman; kompres "sewajarnya" → target ±1600 px sisi panjang, JPEG mutu 0,75 (WP-4.6), tanpa penghematan ekstra.
- **Uji WP-3.1:** 59 pemeriksaan e2e (`tests/e2e-wp3.1/`) + regresi WP-2.3 (36 pemeriksaan) lolos; impor 500 baris ±1–1,5 dtk terhadap mock (angka nyata bergantung Supabase); URL terpanjang ke gateway 992 karakter.

## Peran & izin (hasil perubahan Ketua Tim) – patuhi di WP berikutnya
- **Tiga peran:** `petugas`, `ketua_tim`, `admin`. **Semua keputusan izin lewat `src/lib/auth/permissions.ts`** (murni; `can(role, permission)`, `isStaff`, `homeFor`, `ADMIN_ONLY_PATHS`, dan kebijakan laporan `canModifyReport/canDeleteReport/canViewReport`). Jangan menulis `role === "admin"` di route/halaman.
- **API:** `requireSession({ permission: "…", full?: true })` → peran diambil dari DB (cookie bisa usang). Route yang memakai kebijakan laporan: `requireSession({ verifyRole: true })` lalu `assertCanModify` / `assertCanDelete` (di `reports/service.ts`) atau `canViewReport`. Aksi atas nama orang lain: `requireSession({ permission: "reports.createForOthers", full: true })`. **Auth selalu sebelum parse body.**
- **Halaman:** menu disaring per peran (`adminOnly` di `components/layout/nav.ts`); middleware mengarahkan ketua tim dari halaman khusus admin ke `/admin/dashboard`; halaman khusus admin memakai `requirePageRole(["admin"])`; layout `(admin)/admin` menerima admin & ketua tim (scope full).
- **Ketua tim & admin selalu wajib password**, tak ada di daftar nama publik. Laporan: kolom `created_by`; ketua tim mengubah hanya yang ia buat (atau miliknya); menghapus laporan petugas selain verified.
- **Bug lama yang ditemukan & diperbaiki:** embed `officers(full_name)` pada `reports` ambigu (reports punya beberapa FK ke officers: officer_id, created_by, verified_by, deleted_by) → PostgREST akan menolak (PGRST201). Kini `officers!reports_officer_id_fkey(...)`. **Untuk setiap embed ke `officers` dari `reports`/`activities`, SELALU sebut nama FK.**
- **Uji:** unit matriks izin + kebijakan laporan; migrasi 0003 di PGlite; e2e ketua tim 27; regresi WP-3.1 (59) & WP-2.3 (36) lolos. Semua tes tersimpan di `tests/` (lihat `tests/README.md`).

## Perintah
`npm install` · `npm run check:setup` · `npm run dev` · `npx tsc --noEmit` · `npm run build` · `npm run google:auth`

## Hutang teknis
- ~~TD-01~~ selesai (camelCase via `ok()`). ~~TD-02~~ selesai (`lib/db/types.ts`).
- TD-03 Ejaan password lama/baru & aturan lain di `session/password` masih sebagian di route (bukan di schema) — rapikan saat menyentuhnya.
- TD-04 Belum ada rate limit per IP. Kunci per-akun bisa disalahgunakan untuk mengunci akun `admin` dari luar (DoS 15 menit) dan `GET /api/officers/options` terbuka untuk umum (hanya nama + 4 digit akhir NIP, maks 20 hasil) → WP-8.1 (rate limit per IP).
- TD-05 Harness uji WP-2.3 & WP-3.1 ada di `tests/e2e-wp2.3/`, `tests/e2e-wp3.1/` (path absolut sandbox); jadikan tes resmi di WP-8.2.
- TD-06 (sebagian tertutup) Petugas nonaktif tak bisa dibuatkan laporan (`officer_inactive`), tetapi sesi petugas biasa yang sudah ada masih bisa mengisi draft/mengunggah foto sampai cookie habis. Tutup di WP-4.1 dengan `verifyRole` juga untuk petugas pada aksi tulis.
- TD-07 `statusOptions` diambil dari ≤5.000 baris `officers` tiap panggilan daftar; cukup untuk ratusan petugas, ganti ke view/RPC `distinct` bila jauh lebih besar.

## Log keputusan & perubahan
| Tanggal | Perubahan |
|---|---|
| 2026-12-14 | Fondasi dibuat. Keputusan awal D-01..D-14 (stack, password per orang, 1 petugas/1 tanggal, Drive OAuth Gmail, verifikasi opsional, tanpa migrasi data). |
| 2026-12-14 | Ditambah: master Tujuan/Kecamatan/Desa (D-09); peserta kegiatan + jatah + monitoring (D-10, D-11); migrasi 0002; `createReportSchema.purpose` → `purposeId`; service menegakkan R-04/R-05/R-06. |
| 2026-12-14 | WP-2.1 selesai: Tailwind v4, token desain "lembar peta", Atkinson Hyperlegible, 11 komponen UI, 2 kerangka, galeri dev. Toast dipindah ke WP-2.2 (sesuai tabel). Border kontrol digelapkan agar kontras ≥ 3:1. Dependensi baru: tailwindcss, @tailwindcss/postcss, postcss, lucide-react, @fontsource/atkinson-hyperlegible. |
| 2026-12-14 | WP-2.2 selesai. Keputusan baru: D-22 pembacaan DB wajib `ensureOk` (503 `db_unavailable`); D-23 kolom jsonb tidak di-camelize. Perubahan kecil: `ymd` kini memvalidasi tanggal kalender nyata; `getSetting` melempar saat DB gangguan; toast dirender di dalam dialog modal (rancangan top-layer awal dibuang karena `inert`). Dependensi: tidak ada baru. |
| 2026-12-14 | **Perbaikan penting (migrasi):** sejak 30 Mei 2026 proyek Supabase baru tidak memberi hak otomatis pada tabel baru di `public` → `service_role` ditolak (42501) di semua tabel. Terbukti di Postgres uji, lalu 0001 & 0002 diberi `GRANT` eksplisit ke `service_role` (+ default privileges) dan diuji ulang di dua gaya proyek. D-18 diperluas. Env: `SUPABASE_SECRET_KEY` (sb_secret_...) menggantikan `SUPABASE_SERVICE_ROLE_KEY` (tetap diterima sebagai cadangan; baris kosong dianggap tak diisi). |
| 2026-12-14 | Ditambah `npm run check:setup` (env, Supabase, Drive; tanpa bocor rahasia). Diuji dengan server PostgREST tiruan (7 skenario) + unit test; jalur sukses Google Drive BELUM teruji (butuh akun pengguna). Ditemukan & diperbaiki: galat jaringan `ENOTFOUND` sempat terbaca "folder tidak ditemukan". **Berikutnya: WP-2.3 setelah check:setup = SIAP.** |
| 2026-12-14 | WP-2.3 selesai. `check:setup` pengguna = SIAP ✔ (Supabase & Drive tersambung; akun Drive 3309data@gmail.com terpakai 7,00 GB dari 15 GB → pantau kuota). Digeser maju dari WP-4.2: `GET /api/officers/options`. Login mendukung `identifier` (jalur admin) selain `officerId`; respons masuk kini menyertakan `role`. Ditambah klaim sesi `mcp` + penegakan server. Diuji: 36 pemeriksaan e2e di browser (mock Supabase stateful, hash bcrypt asli); 2 awalnya gagal karena tes kurang menunggu kompilasi rute dev (dibuktikan 2,48 dtk vs 0,07 dtk), bukan bug produk. |
| 2026-12-15 | WP-3.1 selesai. Keputusan baru: D-24 aksi admin diverifikasi ke DB (bukan percaya peran di cookie); D-25 kompres foto wajar (1600 px / 0,75). Ditemukan & diperbaiki oleh pengujian: `Select` punya opsi kosong ganda pada filter (kini `placeholder={false}`); filter memakan satu layar di HP (kini dilipat); nomor baris galat impor bergeser bila baris kosong dibuang (kini dipertahankan); koreksi hitungan: pemeriksaan WP-2.3 = 36 (sebelumnya tertulis 38). Dependensi baru: papaparse, @types/papaparse, read-excel-file. |
| 2026-12-15 | Peran **Ketua Tim** ditambahkan (permintaan pengguna): bisa menambah laporan (atas nama petugas), menghapus laporan petugas, menambah & mengatur kegiatan; melihat semua laporan & monitoring; tak bisa kelola petugas/master/pengaturan/audit. Migrasi 0003 (enum, `created_by`, `villages.code` unik). Format impor wilayah ditetapkan: `kdkec,nmkec,kddesa,nmdesa`. **Asumsi yang perlu konfirmasi:** lingkup ketua tim = semua kegiatan & petugas (Q10); ketua tim mengubah laporan hanya yang ia buat. Ditemukan/diperbaiki: embed ambigu `officers` dari `reports`; urutan auth-sebelum-validasi di `POST /api/reports`; opsi 'Pilih…' pada Select Peran. |
