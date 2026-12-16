-- =====================================================================
-- 0003: peran Ketua Tim, penelusuran pembuat, kode desa unik (dasar impor wilayah)
-- Jalankan setelah 0001 & 0002.
-- =====================================================================

-- Peran baru. (ADD VALUE tidak bisa dipakai dalam transaksi yang sama; nilai baru dipakai aplikasi setelahnya.)
alter type public.user_role add value if not exists 'ketua_tim';

-- Siapa yang membuat: ketua tim boleh membuat laporan atas nama petugas dan mengubah laporan yang ia buat sendiri.
alter table public.reports    add column created_by uuid references public.officers(id) on delete set null;
alter table public.activities add column created_by uuid references public.officers(id) on delete set null;
update public.reports set created_by = officer_id where created_by is null;   -- laporan lama: dibuat oleh pemiliknya

-- Impor wilayah memakai kolom kdkec,nmkec,kddesa,nmdesa → kode desa (kddesa) harus unik secara global.
-- (districts.code sudah unik dari 0002.)
create unique index villages_code_key on public.villages (code) where code is not null;

-- Hak akses: kolom baru mengikuti hak tabel (GRANT dari 0001/0002 berlaku); diulang agar aman bila dijalankan terpisah.
grant select, insert, update, delete on all tables in schema public to service_role;
