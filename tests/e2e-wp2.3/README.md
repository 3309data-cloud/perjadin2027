Harness uji WP-2.3 (dijalankan di sandbox pengembangan; path absolut `/home/claude/...` & `/tmp/...` perlu disesuaikan).
1. `node seed.mjs` → membuat /tmp/seed.json (petugas dengan hash bcrypt asli)
2. `node mock.mjs` → server PostgREST tiruan stateful di :54321 (officers, app_settings, audit_log; /__state)
3. `next dev -p 3130` dengan SUPABASE_URL=http://127.0.0.1:54321 + env lain dummy
4. `python3 e2e.py` (Playwright) → 36 pemeriksaan alur masuk/ganti password/penguncian/open-redirect
Ditulis ulang sebagai tes resmi di WP-8.2.
