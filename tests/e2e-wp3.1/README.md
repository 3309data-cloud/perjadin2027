Harness uji WP-3.1 (59 pemeriksaan; dijalankan di sandbox pengembangan; path `/tmp/w31` & `/home/claude/...` perlu disesuaikan).
1. `node seed.mjs` (62 petugas, 2 admin, bcrypt asli) dan `python3 make-files.py` (berkas impor uji)
2. `node mock.mjs` → server PostgREST tiruan stateful di :54322 (filter eq/neq/in/or-ilike/not.is.null, order, limit/offset, count, POST 409, PATCH, `/__state`, `/__stats`)
3. `next dev -p 3140` dengan SUPABASE_URL=http://127.0.0.1:54322 + env lain dummy
4. `python3 e2e.py` (Playwright). Pelajaran: tunggu BARIS yang dimaksud (bukan teks ringkasan), pakai `exact=True` untuk lencana angka (toast pindah ke dalam dialog), dan hitung ulang angka harapan.
Ditulis ulang sebagai tes resmi di WP-8.2.
