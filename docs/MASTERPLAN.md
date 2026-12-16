# MASTERPLAN – Aplikasi Laporan Perjalanan Dinas (Perjadin)

> Sumber kebenaran desain. Status pekerjaan ada di `STATUS.md`. DDL persis ada di `supabase/migrations/*.sql`.
> Perubahan keputusan **dicatat** di `STATUS.md §Log`, tidak menimpa diam-diam.

## 0. Cara memakai dokumen ini (hemat token)
1. Sesi baru: unggah zip proyek + tempel prompt dari `STATUS.md`. AI **hanya** membaca `STATUS.md`, bagian MASTERPLAN yang dirujuk WP, dan file yang tercantum di WP. Tidak perlu membaca ulang seluruh kode/percakapan.
2. Satu sesi = 1–2 Work Package (WP, §11). Selesai → typecheck → perbarui `STATUS.md` → zip.
3. Aturan hemat: kontrak dulu (zod + tipe) baru UI · edit file, jangan tulis ulang utuh · jangan refactor di luar WP · pakai komponen `components/ui` bersama · jawaban ringkas, tanpa mengulang isi file.
4. Keselarasan: setiap WP wajib patuh pada Keputusan (§2), Aturan Bisnis (§5), Kontrak API (§7), Standar (§12). Bila perlu menyimpang → berhenti, tanyakan, catat di Log.

## 1. Tujuan & ruang lingkup
Mengganti Google Form + Google Sheets + cetak lama menjadi web app: petugas mengisi laporan dari HP (foto ke Google Drive), admin mengelola master/kegiatan/peserta/jatah, memonitor, dan mencetak **PDF & Word** dari satu sumber data, dengan arsitektur dokumen yang mudah ditambah (kwitansi, surat pernyataan, SPD, dst).
**Bukan tujuan (sekarang):** login Google, migrasi data lama, offline penuh, multi-instansi, notifikasi otomatis.
**Skala:** ± 2.200 laporan/tahun, puluhan–ratusan petugas, deploy Vercel, DB Supabase, foto Gmail Drive.

## 2. Keputusan (D-xx)
| ID | Keputusan | Status |
|---|---|---|
| D-01 | Next.js 15 App Router + TypeScript + Tailwind; Supabase Postgres; Vercel | final |
| D-02 | Semua akses DB lewat server (service role). RLS aktif **tanpa policy** (deny-all untuk anon/authenticated) | final |
| D-03 | Akun = tabel `officers` (NIP/Kode Sobat = `identifier`). Password bcrypt per orang, default dari env `DEFAULT_OFFICER_PASSWORD` (`S3mangat`), `must_change_password` true; kunci 15 menit setelah 5 salah | final |
| D-04 | Sesi cookie JWT httpOnly: scope `draft` (pilih nama, 12 jam) dan `full` (password, 2 jam). Admin selalu `full` | final |
| D-05 | 1 petugas × 1 tanggal = 1 laporan aktif (partial unique index, draft ikut dihitung). Duplikat → 409 + tautan laporan lama | final |
| D-06 | Status laporan: `draft → submitted → (needs_revision) → verified`. Verifikasi opsional via setting `workflow.require_verification` (default off; off = `submitted` dianggap final) | final |
| D-07 | Hapus = soft delete (`deleted_at`) + `audit_log` untuk semua mutasi penting | final |
| D-08 | Kegiatan aktif otomatis: hari ini (WIB) ∈ [`start_date`, `end_date`+`grace_days`], dengan `status_override` (active/inactive/null). Dihitung di view `activities_with_status` | final |
| D-09 | **Tujuan Kegiatan, Kecamatan, Desa = master yang diisi admin**; semua input berupa dropdown. Tujuan per kegiatan bisa dibatasi (`activity_purposes`, kosong = semua tujuan aktif) | final |
| D-10 | **Peserta & jatah**: `activity_officers(quota)`. `participant_mode`: `restricted` (hanya terdaftar, default) / `open`. `quota_enforcement`: `off`/`warn` (default)/`block` | final |
| D-11 | Hitungan jatah: **terpakai** = laporan non-draft; draft dihitung terpisah; batas saat membuat laporan memakai **total (draft+non-draft)** agar draft tak bisa menembus jatah | final |
| D-12 | Foto: Google Drive via OAuth akun Gmail (scope `drive.file`), file privat, ditampilkan lewat proxy `/api/photos/[id]`; kompres di klien (≈1600px, JPEG 0,75), 1 foto/request (batas body Vercel 4,5 MB), maks 6/lokasi (setting) | final |
| D-13 | Dokumen: satu `DocModel` netral → renderer **PDF (pdfmake)** & **DOCX (docx)**. Template = modul terdaftar di registry; tambahan: template teks ber-placeholder yang diedit admin | final |
| D-14 | Tidak ada migrasi data lama (tahun berbeda) | final |
| D-15 | UI bahasa Indonesia, mobile-first (uji 360px), komponen UI sendiri yang kecil (tanpa library UI besar) | final |
| D-16 | Tanpa ORM: supabase-js + tipe manual `src/lib/db/types.ts` (diperbarui tiap migrasi) | final |
| D-17 | Validasi zod di setiap batas API; skema dibagi pakai client & server (`src/lib/schemas/*`) | final |
| D-18 | Setiap migrasi yang membuat tabel/view **wajib** mengakhiri dengan `enable row level security` + `revoke ... from anon, authenticated` + `grant ... to service_role` eksplisit (proyek Supabase baru tak lagi memberi hak otomatis) | final |
| D-19 | Semua list di-paginasi di server; tidak ada unduh seluruh dataset ke browser (kesalahan terbesar aplikasi lama) | final |
| D-20 | Atomisitas simpan isi laporan (lokasi+teks) via fungsi Postgres RPC `save_report_content` (supabase-js tak punya transaksi) | final (WP-4.1) |
| D-21 | Konvensi JSON API: request & response **camelCase**; error `{error:{code,message,...}}`; kode error stabil (§7) | final |
| D-22 | Pembacaan DB wajib melalui `ensureOk()`: gangguan database → 503 `db_unavailable` (bukan 404/“tidak ditemukan”); pengaturan keamanan tak boleh turun ke default saat DB gangguan | final |
| D-23 | Respons API camelCase otomatis (`ok()`), kecuali isi kolom jsonb (`data/config/value/details/payload`) yang dibiarkan | final |
| D-24 | Aksi admin diverifikasi ke DB di `requireSession({admin})` (peran di cookie bisa usang); admin tidak boleh menonaktifkan/menurunkan diri sendiri atau menghapus admin aktif terakhir | final |
| D-25 | Foto dikompres "sewajarnya": sisi panjang ±1600 px, JPEG 0,75 (keputusan pengguna; kuota Drive aman) | final |
| D-26 | Peran ketiga `ketua_tim` (migrasi 0003). Seluruh keputusan izin lewat `permissions.ts`; `requireSession({permission})` mengambil peran dari DB (bukan cookie) | final |
| D-27 | Impor wilayah (WP-3.3) memakai kolom `kdkec,nmkec,kddesa,nmdesa` (mis. `010,SELO,010001,JRAKAH`). Kode = TEKS; kode desa unik global (index 0003) | final |
| D-28 | Di setiap route: autentikasi/otorisasi SEBELUM validasi isi permintaan (tak ada 422 untuk yang belum berhak) | final |

## 3. Peran & hak akses
Tiga peran (`officers.role`): **petugas**, **ketua_tim**, **admin**. Sumber tunggal aturan: `src/lib/auth/permissions.ts` (matriks `can()` + kebijakan laporan; diuji unit). Route/halaman memanggil di sana, tidak membandingkan peran sendiri.
`Petugas(draft)` = hanya memilih nama · `Petugas(full)` = sudah memasukkan password · Ketua tim & admin **selalu wajib password** (tak muncul di daftar nama publik; masuk lewat "Masuk sebagai admin / ketua tim").
| Aksi | Petugas(draft) | Petugas(full) | Ketua Tim | Admin |
|---|:-:|:-:|:-:|:-:|
| Lihat kegiatan aktif miliknya + sisa jatah | ✔ | ✔ | ✔ | ✔ |
| Buat laporan untuk diri sendiri (R-01..R-06) | ✔ | ✔ | ✔ | ✔ |
| Buat laporan **atas nama petugas lain** | ✖ | ✖ | ✔ | ✔ |
| Ubah/hapus foto & isi **draft** miliknya | ✔ | ✔ | ✔ | ✔ |
| Ubah/hapus laporan **terkirim** miliknya (belum verified) | ✖ (minta password) | ✔ | ✔ | ✔ |
| Ubah laporan petugas lain | ✖ | ✖ | hanya yang **ia buat** (belum verified) | ✔ (semua) |
| **Hapus laporan petugas** (soft delete) | ✖ | ✖ | ✔ (selain verified) | ✔ (semua) |
| Lihat semua laporan, filter, cetak massal | ✖ | ✖ | ✔ | ✔ |
| **Tambah kegiatan & atur kegiatan** (periode, tujuan, peserta, jatah, kode anggaran) | ✖ | ✖ | ✔ | ✔ |
| Monitoring jatah, dashboard | ✖ | ✖ | ✔ | ✔ |
| Pulihkan laporan terhapus; verifikasi / minta revisi | ✖ | ✖ | ✖ | ✔ |
| Kelola petugas & peran, impor, reset password | ✖ | ✖ | ✖ | ✔ |
| Master tujuan & wilayah, pengaturan (kop, penandatangan, flag), audit log | ✖ | ✖ | ✖ | ✔ |
Menu: admin 9 item; ketua tim 4 item (Dashboard, Monitoring jatah, Laporan, Kegiatan). Halaman khusus admin (`ADMIN_ONLY_PATHS`) mengarahkan ketua tim kembali ke dashboard. **Catatan lingkup:** hak ketua tim saat ini berlaku untuk SEMUA kegiatan & petugas (pembatasan per-tim = pertanyaan Q10).

## 4. Model data (ringkas; DDL = `0001` + `0002`)
```
officers ─┐                       purposes ─┬─ activity_purposes ─┐
          ├─ activity_officers ───────────── activities ──────────┤
          │   (quota)                                             │
          └─ reports ─────────────────────────────────────────────┘
               ├─ report_stops ── report_photos     reports.purpose_id → purposes
               │     └ district_id → districts ← villages(district_id); stop.village_id → villages
               └─ generated_documents → document_templates
app_settings · signatories · audit_log
Views: activities_with_status (is_active, report_deadline) · activity_quota_progress (quota, submitted_count, draft_count, total_count, remaining)
```
| Tabel | Isi penting |
|---|---|
| `officers` | identifier (unik), full_name, status, rank_group, role, password_hash, must_change_password, failed_attempts, locked_until, is_active, auth_user_id (masa depan) |
| `activities` | created_by, name, start/end_date, grace_days, status_override, budget_code, budget_code_audited, participant_mode, quota_enforcement |
| `activity_officers` | PK(activity_id, officer_id), quota ≥ 0, note |
| `purposes` / `activity_purposes` | master tujuan (is_active, sort_order) / subset per kegiatan |
| `districts` / `villages` | master wilayah (code, name, is_active); desa → kecamatan (restrict) |
| `reports` | officer_id, created_by (pembuat), activity_id, report_date, purpose_id, status, revision_note, submitted/verified_*, drive_folder_id, data jsonb, deleted_* |
| `report_stops` | report_id, position, district_id (wajib via zod), village_id, summary (urutan kegiatan), visited_people (pejabat/tempat) |
| `report_photos` | report_id, stop_id, drive_file_id, file_name, mime_type, size_bytes, position, caption |
| `app_settings` | key/value jsonb: `workflow.require_verification`, `auth.require_password_for_create`, `report.max_photos_per_stop`, `report.max_stops`(WP), `report.require_photo`(WP), `org.letterhead`, `org.regency_name`(WP), `report.number_format` |
| `signatories` | role_key, full_name, nip, position, is_default, valid_from/to |
| `document_templates` | code (pk), name, is_enabled, config jsonb (parameter/teks template), sort_order |
| `generated_documents`, `audit_log` | jejak cetak & jejak aksi |

**Pemetaan kolom lama → baru:** Nama Survei→`activities.name` · Tujuan Kegiatan→`purposes` · Nama→`officers` · Tanggal Kunjungan→`reports.report_date` · Desa(n)/Kecamatan(n)→`report_stops.village_id/district_id` · Kegiatan(n)→`report_stops.summary` · Nama(n) (pejabat)→`report_stops.visited_people` · Foto(n)→`report_photos` · Ket Aktif/Hapus→`deleted_at` · kode "054"→`activities.budget_code(_audited)`.

## 5. Aturan bisnis (R-xx)
| ID | Aturan | Ditegakkan di |
|---|---|---|
| R-01 | Satu petugas satu laporan aktif per tanggal (draft ikut) | unique index + `createDraftReport` + `check-duplicate` |
| R-02 | Tanggal ≤ hari ini (WIB) dan dalam periode kegiatan (kecuali `override=active`) | service |
| R-03 | Kegiatan harus `is_active` | service |
| R-04 | `restricted`: hanya peserta terdaftar; `open`: semua petugas | service + opsi dropdown |
| R-05 | Jatah: bila petugas punya baris `activity_officers` & enforcement ≠ off: total laporan non-hapus ≥ quota → `warn` (lanjut + peringatan) / `block` (422 `quota_exceeded`) | service |
| R-06 | Tujuan harus aktif dan termasuk subset kegiatan (jika subset terisi) | service |
| R-07 | Laporan 1..`report.max_stops` lokasi (default 5); lokasi wajib punya kecamatan; desa opsional | zod + RPC |
| R-08 | Draft boleh belum lengkap. **Submit** mewajibkan: ≥1 lokasi, ringkasan kegiatan tiap lokasi terisi, ≥1 foto/lokasi bila `report.require_photo` (default true) | endpoint submit |
| R-09 | Ubah/hapus laporan terkirim butuh scope `full` | `assertCanModify` |
| R-10 | `verified` terkunci kecuali admin | `assertCanModify` |
| R-11 | Master yang dipakai tidak bisa dihapus (FK restrict) → nonaktifkan (`is_active=false`); data lama tetap tampil | DB + UI |
| R-12 | Kegiatan non-aktif tetap muncul di arsip admin; laporan lama tetap bisa dicetak | query |
| R-13 | Admin boleh menurunkan jatah di bawah terpakai (sisa bisa negatif, ditandai "melebihi") | UI |
| R-14 | Password ≥ 8, tidak sama dengan password awal; kunci 15 mnt setelah 5 salah | sudah ada |
| R-15 | Hapus foto → hapus file Drive (best-effort, kegagalan dicatat) | sudah ada |
| R-16 | Menghapus peserta kegiatan yang sudah punya laporan ditolak (nonaktifkan jatah=0 saja) | WP-3.5 |
| R-17 | Ketua tim: boleh membuat laporan atas nama petugas aktif; mengubah hanya laporan yang IA BUAT (atau miliknya sendiri) selama belum verified; menghapus laporan petugas selain verified | `canModifyReport`/`canDeleteReport` |
| R-18 | Laporan tak dapat dibuatkan untuk petugas nonaktif (`officer_inactive`) | service |

## 6. Arsitektur & peta folder
Lapisan (arah impor satu arah): `app/api/*` & `app/(ui)` → `lib/<domain>/service.ts` → `lib/db`, `lib/drive`. **Komponen UI tidak boleh mengimpor kode `server-only`.** Route API tipis: auth → zod → service → respons.
```
src/
  app/
    page.tsx                       # pilih nama / login
    (petugas)/beranda, laporan/baru, laporan/[id]
    (admin)/admin/{dashboard,monitoring,laporan,kegiatan,petugas,wilayah,tujuan,pengaturan,audit}
    api/...                        # §7
  components/ui/                   # Button Input Select Dialog Toast Table Badge Progress EmptyState Stepper
  components/{report,admin}/       # komponen domain
  lib/
    auth/ (password, session, token, redirect)  db/types.ts  supabase/admin.ts  drive/  http.ts  case.ts  env.ts
  middleware.ts                    # penjaga halaman (/admin, /beranda, /laporan)
    schemas/                       # zod bersama (client+server)
    reports/ activities/ officers/ master/ monitoring/   # service.ts per domain
    documents/ {model.ts, registry.ts, renderers/{pdf.ts,docx.ts}, templates/*.ts, fonts/}
    client/ {api.ts, compress-image.ts, upload-queue.ts, draft-cache.ts}
supabase/migrations/  0001 ✔  0002 ✔  0003(RPC) ...
docs/ MASTERPLAN.md STATUS.md
```
**Hutang teknis:** lihat `STATUS.md §Hutang teknis`.

## 7. Kontrak API
Kode error stabil: `unauthenticated 401` · `password_required 403` · `forbidden 403` · `locked 403/423` · `not_found 404` · `validation 422` · `duplicate_report 409` · `activity_inactive` · `date_future` · `date_out_of_range` · `purpose_invalid` · `purpose_not_allowed` · `not_participant 403` · `quota_exceeded 422` · `photo_limit` · `too_large 413` · `unsupported_type 415` · `drive_auth/drive_quota/drive_error 502` · `db_unavailable 503` · `password_change_required 403` · `duplicate_identifier 409` · `self_modification 422` · `last_admin 422` · `empty_import 422`. Kode sisi klien (dibuat `api()`): `network` · `timeout` · `aborted` · `bad_response` · `server` · `rate_limited`.
| Endpoint | Fungsi | Akses | Status |
|---|---|---|---|
| `GET/POST/DELETE /api/session` | siapa saya / masuk (`officerId`[+password] atau `identifier`+password; respons memuat `role`,`scope`,`mustChangePassword`) / keluar | publik | ✔ |
| `POST /api/session/password` | ganti password sendiri | full | ✔ |
| `POST /api/admin/officers/import` | impor petugas (`dryRun` untuk pratinjau) | admin | ✔ |
| `POST /api/admin/officers/[id]/password` | set/reset password | admin | ✔ |
| `GET /api/reports/check-duplicate` | peringatan dini | sesi | ✔ |
| `POST /api/reports` | buat draft (R-01..R-06) → `{report, warnings[]}` | sesi | ✔ |
| `POST /api/reports/[id]/photos` · `GET/DELETE /api/photos/[id]` | foto | pemilik/admin | ✔ |
| `GET /api/officers/options?q=` | pencarian nama (min 2 huruf, maks 20, tanpa admin/nonaktif, NIP 4 digit akhir) | publik* | ✔ (WP-2.3) |
| `GET /api/activities/available` | kegiatan aktif milik saya + `quota/used/remaining` | sesi | WP-4.2 |
| `GET /api/master/{purposes,districts,villages}` | dropdown (cache) | sesi | WP-4.2 |
| `GET /api/reports` · `GET/PATCH/DELETE /api/reports/[id]` | daftar (paginasi/filter) · detail · simpan isi (RPC) · hapus lunak | pemilik · ketua tim (lihat semua, hapus, ubah buatannya) · admin (semua) | WP-4.1/5.1 |
| `POST /api/reports/[id]/submit` | validasi R-08 lalu kirim | pemilik/admin | WP-4.1 |
| `POST /api/reports/[id]/{restore,verify,request-revision}` | admin | admin | WP-5.2/5.3 |
| `GET/POST /api/admin/officers` · `PATCH /api/admin/officers/[id]` | daftar (cari/filter/paginasi) · tambah · ubah profil/peran/aktif (menolak ubah diri sendiri & admin terakhir) | admin | ✔ (WP-3.1) |
| `CRUD /api/admin/{purposes,districts,villages}` · `POST /api/admin/regions/import` | master (impor wilayah: kolom `kdkec,nmkec,kddesa,nmdesa`, `dryRun`) | admin | WP-3.2/3.3 |
| `CRUD /api/admin/activities` · `PUT .../[id]/purposes` · `PUT/POST .../[id]/officers` (+`/import`, `/copy-from/[otherId]`) | kegiatan, subset tujuan, peserta & jatah | **admin & ketua tim** (`activities.manage`) | WP-3.4/3.5 |
| `GET /api/admin/monitoring/quota?activityId&filter` | progres jatah | admin & ketua tim | WP-7.1 |
| `GET/PATCH /api/admin/settings` · `CRUD /api/admin/signatories` | pengaturan | admin | WP-3.6 |
| `GET /api/documents/[template]?reportId&format=pdf\|docx` · `POST .../bulk` | unduh dokumen | pemilik/admin | WP-6.x |
| `GET /api/admin/audit` | audit log | admin | WP-5.4 |
\* hanya `id` + `fullName` + `identifier` terpotong; pertimbangkan batasi lewat setting bila perlu.

## 8. Layar & perilaku
**Petugas (mobile-first)**
- **S1 Pilih nama** ✔: cari ketik (debounce), ingat pilihan terakhir (localStorage), ganti password dipaksa server bila `mustChangePassword`.
- **S2 Beranda**: kartu kegiatan (nama, periode, **jatah terpakai/sisa + progress bar**, tombol "Buat laporan"), daftar draft ("Lanjutkan"), laporan terkirim.
- **S3 Form (stepper, autosave ±1,5 dtk + salinan lokal, indikator "Tersimpan")**: ① Kegiatan & tanggal (peringatan duplikat/kuota inline) ② Tujuan ③ Lokasi (kartu berulang: kecamatan→desa berantai, ringkasan kegiatan, pejabat/tempat) ④ Foto per lokasi (kamera/galeri, kompres, antrean, retry, hapus, urut) ⑤ Tinjau & Kirim (ringkas + validasi R-08).
- **S4 Detail**: lihat, unduh PDF/Word, Ubah (prompt password), Hapus.

**Admin**
- **A1 Dashboard**: kartu (laporan bulan ini, kegiatan aktif, petugas belum lapor), grafik bulanan, rekap kegiatan × bulan (pengganti "Rekap" lama, dihitung SQL).
- **A2 Monitoring jatah**: pilih kegiatan → ringkasan (Σ jatah, terbuat, sisa, %) + tabel petugas (jatah, terkirim, draft, sisa, progress, chip *Belum mulai / Berjalan / Selesai / Melebihi*); filter "belum buat", "kurang", "melebihi"; urut; tab "per petugas lintas kegiatan"; ekspor XLSX; tombol **Salin daftar yang belum lapor** (teks siap tempel WA).
- **A3 Laporan**: tabel server-side (filter kegiatan/petugas/tanggal/status/hapus), detail, edit, hapus/pulihkan, cetak satuan & massal (centang).
- **A4 Kegiatan**: tab *Info* (periode, grace, override, kode anggaran, mode peserta, enforcement) · *Tujuan* (centang subset) · *Peserta & Jatah* (tambah massal dengan cari/filter status, jatah default untuk semua terpilih, edit inline, impor CSV `identifier,quota`, **salin dari kegiatan lain**) · *Ringkasan*.
- **A5 Petugas** (daftar, impor, aktif/nonaktif, reset password) · **A6 Wilayah** (kecamatan/desa + impor CSV) · **A7 Tujuan** · **A8 Pengaturan** (kop, penandatangan, flag, template dokumen) · **A9 Audit**.

## 9. Mesin dokumen
```ts
type Block = Heading | Paragraph | KeyValueTable | Table | BoxSection{title,children} | ImageGrid{columns,images[]} | Signature{...} | PageBreak | Letterhead
interface DocModel { meta:{title,fileName}; page:{size:'A4',margin}; blocks: Block[] }
interface DocumentTemplate<C> { code; name; loadContext(input): Promise<C>; build(ctx: C, settings): DocModel }
```
- `renderDocx(model)` & `renderPdf(model)` menerima model yang sama → tata letak selalu identik; paginasi diurus engine (tak ada trik DOM lagi).
- Template `laporan_perjadin`: Letterhead (opsional) → judul → **A. Umum** (nama petugas, tujuan=desa+kecamatan, jadwal=hari+tanggal panjang, kode anggaran membiayai/diperiksa, kotak TTD petugas) → **B. Urutan kegiatan** (baris berjam `07.00–08.00 uraian` ditampilkan 2 kolom, tanpa jam = lebar penuh) → **C. Pejabat & tempat** → **D. Foto** (grid 2 kolom, maks `max_photos_per_stop`). Satu halaman-grup per lokasi.
- Gambar: ambil dari Drive via service, konkurensi 4, tidak di-resize ulang di server (sudah dikompres klien). Font PDF: Arimo/Liberation Sans (kompatibel Arial) di `fonts/`.
- **Menambah dokumen baru (5 langkah):** (1) kirim contoh/format ke AI → (2) buat `templates/<code>.ts` (loadContext+build) → (3) daftarkan di `registry.ts` → (4) tambah baris `document_templates` → (5) muncul otomatis di menu Cetak. Untuk surat ber-teks tetap: cukup isi **template teks** di Pengaturan dengan placeholder (`{{officer.fullName}}`, `{{report.dateLong}}`, `{{activity.name}}`, `{{signatory.kepala.name}}`, `{{org.regency}}`, …) tanpa coding.
- Batas Vercel: 1 laporan < 10 dtk. Cetak massal = klien memanggil per-chunk (≤10 laporan) lalu menggabungkan (pdf-lib / zip DOCX); progres ditampilkan.

## 10. Foto & Drive
Struktur: `Root / {Tahun} / {Nama Kegiatan} / {YYYY-MM-DD} - {Nama Petugas}`; folder id disimpan di `reports.drive_folder_id` (klien mengunggah **berurutan** agar tak ada folder ganda). Klien: `createImageBitmap(..., {imageOrientation:'from-image'})` → canvas sisi panjang 1600px → JPEG 0,75 → antrean (retry 3× backoff, bisa lanjut setelah refresh bila gagal). Foto tidak publik; tampil lewat proxy dengan cache privat 1 hari. Perkiraan 2.200 laporan × ±6 foto × ≈0,4 MB ≈ 5 GB/tahun dari kuota 15 GB — pantau di dashboard (WP-8.3).

## 11. Roadmap – Work Package
Ukuran: S ≈ ½ sesi · M ≈ 1 sesi · L ≈ 2 sesi. "Baca" = hanya ini yang dibuka AI.
| WP | Judul | Uk. | Bergantung | Baca/Sentuh | Selesai bila |
|---|---|:-:|---|---|---|
| **Fase 1 – Fondasi** | | | | | |
| 1.1–1.6 | Skema 0001/0002, auth+sesi, Drive, impor petugas, draft laporan + duplikat/peserta/jatah | – | – | — | ✔ selesai |
| **Fase 2 – Dasar UI** | | | | | |
| 2.1 ✔ | Tailwind, layout, token desain, `components/ui` dasar | M | – | `app/`, `components/ui` | halaman contoh responsif 360px — **selesai** |
| 2.2 ✔ | `lib/db/types.ts`, `lib/schemas/*`, `lib/client/api.ts` (fetch+mapping error), toast, camelCase (TD-01), guard rute | M | 2.1 | `lib/http.ts`, route yang ada | semua route existing camelCase; error tampil sebagai toast |
| 2.3 ✔ | Halaman pilih nama/login + ganti password wajib | S | 2.2 | `api/session*` | alur login/draft/full jalan |
| **Fase 3 – Master Admin** | | | | | |
| 3.1 ✔ | Petugas: daftar/cari/paginasi, impor CSV/XLSX (pratinjau error), aktif, peran, reset password | M | 2.3 | `officers/import.ts` | impor 500 baris < 10 dtk |
| 3.2 | Tujuan kegiatan CRUD | S | 2.3 | — | tambah/ubah/nonaktif |
| 3.3 | Kecamatan & desa CRUD + impor CSV/XLSX **format `kdkec,nmkec,kddesa,nmdesa`**: kode = TEKS; bila Excel menghilangkan nol → pad kdkec ke 3 & kddesa ke 6 digit; kddesa wajib berawalan kdkec; upsert kecamatan per kdkec & desa per kddesa; `dryRun` pratinjau; tak pernah menghapus | M | 2.3 | — | impor idempotent (upsert by kode/nama) |
| 3.4 | Kegiatan CRUD (admin & ketua tim) (info, periode, grace, override, kode anggaran, mode peserta, enforcement) | M | 3.2 | view `activities_with_status` | status aktif tampil otomatis |
| 3.5 | Kegiatan → tab Tujuan & **Peserta+Jatah** (massal, inline, impor CSV, salin dari kegiatan lain, R-16) | L | 3.1,3.4 | `activity_officers` | jatah tersimpan & bisa disalin |
| 3.6 | Pengaturan: kop (+logo→Drive), penandatangan, flag | M | 2.3 | `app_settings`,`signatories` | disimpan & dipakai dokumen |
| **Fase 4 – Petugas** | | | | | |
| 4.1 | Migrasi 0003: RPC `save_report_content` + API GET/PATCH/submit/DELETE laporan | L | 2.2 | `reports/service.ts` | simpan atomik; R-07..R-10 teruji |
| 4.2 | Endpoint opsi: officers/options, activities/available(+sisa jatah), master dropdown | S | 3.x | — | hanya kegiatan aktif & milik saya |
| 4.3 | Beranda petugas | M | 4.2 | — | kartu jatah & draft |
| 4.4 | Form ①② + buat draft (peringatan duplikat/kuota) | M | 4.1,4.2 | — | duplikat tampil sebelum isi |
| 4.5 | Form ③ lokasi + autosave | L | 4.4 | — | dropdown berantai; tak kehilangan data saat refresh |
| 4.6 | Foto: kompres klien, antrean, progres/retry/hapus | L | 4.5 | `drive/`, photos routes | 6 foto HP stabil di 4G |
| 4.7 | ⑤ Tinjau & kirim + detail + ubah/hapus (prompt password) | M | 4.6 | — | R-08 divalidasi |
| **Fase 5 – Kelola Laporan** | | | | | |
| 5.1 | Daftar laporan admin (filter, paginasi, detail) | M | 4.1 | — | 2.200 baris lancar |
| 5.2 | Edit admin, hapus/pulihkan, riwayat audit per laporan | M | 5.1 | — | — |
| 5.3 | Verifikasi (flag): setujui/minta revisi | S | 5.1 | — | aktif hanya bila flag on |
| 5.4 | Halaman audit log | S | 5.1 | — | — |
| **Fase 6 – Dokumen** | | | | | |
| 6.1 | `DocModel`, registry, renderer DOCX | M | 3.6 | `lib/documents` | DOCX terbuka di Word |
| 6.2 | Renderer PDF (pdfmake) + font + gambar Drive | M | 6.1 | — | PDF A4 benar |
| 6.3 | Template `laporan_perjadin` + endpoint unduh + tombol UI | M | 6.2 | — | cocok dengan format lama (cek visual) |
| 6.4 | Cetak massal (per kegiatan×bulan, centang) chunk+gabung | M | 6.3 | — | 50 laporan tanpa timeout |
| 6.5 | Template teks ber-placeholder + editor admin | M | 6.1 | — | surat sederhana tanpa coding |
| 6.6 | Dokumen tambahan (kwitansi/SPD/surat tugas) per contoh pengguna | S/dok | 6.1 | contoh dokumen | sesuai contoh |
| **Fase 7 – Monitoring** | | | | | |
| 7.1 | API + halaman Monitoring jatah (§8 A2) | M | 3.5 | view `activity_quota_progress` | siapa belum/kurang jelas |
| 7.2 | Dashboard admin + rekap kegiatan×bulan×petugas | M | 5.1 | — | tanpa unduh dataset penuh |
| 7.3 | Ekspor XLSX (monitoring, rekap, daftar) | S | 7.1 | SheetJS | — |
| 7.4 | Salin daftar belum lapor (teks WA) | S | 7.1 | — | — |
| **Fase 8 – Pengerasan** | | | | | |
| 8.1 | Rate limit (buat laporan/login), header keamanan/CSP | M | – | — | — |
| 8.2 | Tes: parser, aturan service (PGlite), e2e smoke (Playwright) | M | – | — | alur kritis hijau |
| 8.3 | Backup Supabase berkala, cron keep-alive, skrip pembersih file Drive yatim, pantau kuota Drive | M | – | — | — |
| 8.4 | A11y/performa, PWA installable | S | – | — | — |
| 8.5 | Panduan pengguna (petugas 1 halaman, admin) + runbook | S | – | — | — |
**Backlog:** login Supabase Auth · peran verifier · antrean offline penuh · notifikasi · TTD gambar · multi-kabupaten.

## 12. Standar & Definition of Done
- DB snake_case; JSON camelCase; tanggal `YYYY-MM-DD` (zona `Asia/Jakarta`); pesan ke pengguna bahasa Indonesia yang jelas dan bisa ditindaklanjuti.
- Tiap mutasi → `audit()`. Tiap input → zod. Tiap list → paginasi. Tiap migrasi → RLS+revoke (D-18) + diuji (PGlite).
- Rahasia hanya di server/env; tak ada `NEXT_PUBLIC_` untuk kunci apa pun.
- **DoD tiap WP:** `tsc` & `next build` lolos · acceptance terpenuhi · UI diuji 360px · error path menampilkan pesan (bukan layar kosong) · `STATUS.md` diperbarui · zip terbaru.

## 13. Risiko & mitigasi
Kuota Drive 15 GB (kompres, pantau) · batas body/durasi Vercel (1 foto/request, cetak massal chunk) · token Google mati bila app "Testing" (wajib *Publish app*) · Supabase gratis **menjeda proyek setelah ±1 minggu tak aktif** (cron keep-alive/upgrade) · pembuatan draft tanpa password bisa dipalsukan (flag `auth.require_password_for_create`, rate limit 8.1) · fidelitas PDF vs format lama (WP-6.3 cek visual) · HEIC iPhone (fallback pesan + konversi klien) · folder Drive ganda bila unggah paralel (unggah berurutan).

## 14. Pertanyaan terbuka (default dipakai bila tak dijawab)
Q10 **Lingkup ketua tim**: semua kegiatan & semua petugas (default saat ini), atau hanya tim/kegiatan miliknya? (bila per-tim: tambah `teams`, `team_id` pada petugas & kegiatan, filter di semua daftar/izin.) · Q11 Boleh ketua tim menambah master Tujuan kegiatan? (default: tidak, admin saja) · 
Q1 Satu kabupaten saja? → ya, nama di `org.regency_name`. · Q2 Kode anggaran "Membiayai" ≠ "Diperiksa"? → dua field per kegiatan. · Q3 TTD petugas? → kotak kosong seperti lama. · Q4 Format kode kecamatan (angka 3 digit seperti prefix lama)? → bebas teks, opsional. · Q5 Jatah per bulan? → tidak, total per kegiatan. · Q6 Petugas boleh hapus laporan sendiri? → ya (soft, wajib password). · Q7 Maks lokasi? → 5. · Q8 Penomoran dokumen? → ditunda sampai ada contoh. · Q9 Foto wajib ≥1/lokasi? → ya.

## Lampiran – Environment
`SUPABASE_URL` `SUPABASE_SECRET_KEY` `SESSION_SECRET` `DEFAULT_OFFICER_PASSWORD` `GOOGLE_CLIENT_ID` `GOOGLE_CLIENT_SECRET` `GOOGLE_REFRESH_TOKEN` `GOOGLE_DRIVE_ROOT_FOLDER_ID` `APP_TIMEZONE` (semua server-only).
