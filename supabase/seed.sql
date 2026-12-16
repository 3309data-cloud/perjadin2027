-- Jalankan setelah 0001_init.sql

insert into public.app_settings (key, value, description) values
  ('workflow.require_verification', 'false'::jsonb, 'Jika true, laporan harus diverifikasi sebelum dianggap final.'),
  ('auth.require_password_for_create', 'false'::jsonb, 'Jika true, petugas wajib memasukkan password juga saat membuat laporan baru.'),
  ('report.max_photos_per_stop', '6'::jsonb, 'Maksimal foto per lokasi kunjungan.'),
  ('org.letterhead', '{"lines":["NAMA INSTANSI","Alamat instansi"],"logo_drive_file_id":null}'::jsonb, 'Kop surat untuk dokumen.'),
  ('report.number_format', '{"pattern":"{seq:3}/PERJADIN/{mm}/{yyyy}"}'::jsonb, 'Format penomoran dokumen.')
on conflict (key) do nothing;

insert into public.document_templates (code, name, description, sort_order) values
  ('laporan_perjadin', 'Laporan Perjalanan Dinas', 'Format A–D (umum, urutan kegiatan, pejabat, foto)', 1)
on conflict (code) do nothing;

-- Admin pertama (password awal S3mangat – WAJIB diganti saat login pertama).
insert into public.officers (identifier, full_name, role, password_hash, must_change_password)
values ('admin', 'Administrator', 'admin',
        extensions.crypt('S3mangat', extensions.gen_salt('bf', 10)), true)
on conflict (identifier) do nothing;
