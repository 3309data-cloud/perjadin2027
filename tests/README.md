# Tes (dijalankan di sandbox pengembangan; path absolut `/home/claude/...`, `/tmp/...` perlu disesuaikan — dijadikan tes resmi di WP-8.2)
- `unit/*.mts`  : `node --experimental-strip-types <berkas>` (camelCase+klien API, tanggal+redirect, matriks izin & kebijakan laporan). `check-setup.test.mjs`: `node`.
- `db/*.mjs`    : Postgres in-memory (PGlite): GRANT service_role di proyek Supabase baru; migrasi 0003 (peran, created_by, kode desa unik).
- `e2e-wp2.3/`  : login/ganti password/penguncian (36)    · `e2e-wp3.1/` : kelola petugas & impor (59)    · `e2e-ketua-tim/` : peran ketua tim (27)
  Semua e2e: server PostgREST tiruan `mock.mjs` + `next dev` + Playwright (Python).
