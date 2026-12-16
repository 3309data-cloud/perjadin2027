-- =====================================================================
-- PERJADIN – Skema fondasi (Supabase / PostgreSQL)
-- Jalankan sekali di Supabase Dashboard > SQL Editor.
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

create type public.user_role     as enum ('admin', 'petugas');
create type public.report_status as enum ('draft', 'submitted', 'needs_revision', 'verified');

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------
-- PETUGAS (dipakai juga sebagai akun; password per orang)
-- ---------------------------------------------------------------------
create table public.officers (
  id                   uuid primary key default gen_random_uuid(),
  identifier           text not null unique,          -- NIP / Kode Sobat
  full_name            text not null,
  status               text,                          -- mis. PNS / Mitra
  rank_group           text,                          -- Pangkat/Gol
  role                 public.user_role not null default 'petugas',
  password_hash        text not null,                 -- bcrypt, TIDAK pernah plaintext
  must_change_password boolean not null default true,
  failed_attempts      int not null default 0,
  locked_until         timestamptz,
  is_active            boolean not null default true,
  auth_user_id         uuid unique references auth.users(id) on delete set null, -- untuk login Supabase Auth di masa depan
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger trg_officers_updated before update on public.officers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- MASTER KEGIATAN (status aktif dihitung otomatis dari tanggal)
-- ---------------------------------------------------------------------
create table public.activities (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  description      text,
  start_date       date not null,
  end_date         date not null,
  grace_days       int  not null default 0 check (grace_days >= 0), -- toleransi isi laporan setelah end_date
  status_override  text check (status_override in ('active', 'inactive')), -- null = otomatis
  purpose_options  text[] not null default '{}',      -- pilihan "Tujuan Kegiatan"
  budget_code      text,                              -- pengganti kode "054" yang dulu hardcode
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint activities_dates_ok check (end_date >= start_date)
);
create trigger trg_activities_updated before update on public.activities
  for each row execute function public.set_updated_at();

create view public.activities_with_status with (security_invoker = true) as
select a.*,
       (a.end_date + a.grace_days) as report_deadline,
       case a.status_override
         when 'inactive' then false
         when 'active'   then true
         else (timezone('Asia/Jakarta', now())::date between a.start_date and (a.end_date + a.grace_days))
       end as is_active
from public.activities a;

-- ---------------------------------------------------------------------
-- LAPORAN (1 petugas x 1 tanggal)
-- ---------------------------------------------------------------------
create table public.reports (
  id              uuid primary key default gen_random_uuid(),
  officer_id      uuid not null references public.officers(id),
  activity_id     uuid not null references public.activities(id),
  report_date     date not null,
  purpose         text,                               -- "Tujuan Kegiatan"
  status          public.report_status not null default 'draft',
  revision_note   text,
  submitted_at    timestamptz,
  verified_at     timestamptz,
  verified_by     uuid references public.officers(id),
  drive_folder_id text,                               -- folder Drive laporan ini
  data            jsonb not null default '{}'::jsonb, -- parameter kustom per jenis dokumen
  deleted_at      timestamptz,                        -- soft delete
  deleted_by      uuid references public.officers(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger trg_reports_updated before update on public.reports
  for each row execute function public.set_updated_at();

-- Aturan bisnis: satu petugas hanya boleh punya SATU laporan aktif per tanggal.
create unique index reports_one_per_officer_date
  on public.reports (officer_id, report_date) where deleted_at is null;
create index reports_activity_date_idx on public.reports (activity_id, report_date) where deleted_at is null;
create index reports_status_idx        on public.reports (status) where deleted_at is null;

-- Lokasi kunjungan (pengganti kolom Desa(1..5), Kecamatan(1..5), dst.)
create table public.report_stops (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references public.reports(id) on delete cascade,
  position      smallint not null,
  village       text,                                  -- Desa
  district      text,                                  -- Kecamatan
  summary       text,                                  -- B. Urutan kegiatan (ringkasan hasil)
  visited_people text,                                 -- C. Pejabat & tempat yang dikunjungi
  created_at    timestamptz not null default now(),
  unique (report_id, position)
);

create table public.report_photos (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references public.reports(id) on delete cascade,
  stop_id       uuid not null references public.report_stops(id) on delete cascade,
  drive_file_id text not null,
  file_name     text not null,
  mime_type     text not null,
  size_bytes    int  not null,
  position      smallint not null default 1,
  caption       text,
  created_at    timestamptz not null default now()
);
create index report_photos_report_idx on public.report_photos (report_id);
create index report_photos_stop_idx   on public.report_photos (stop_id);

-- ---------------------------------------------------------------------
-- PENGATURAN DINAMIS, PENANDATANGAN, TEMPLATE DOKUMEN
-- ---------------------------------------------------------------------
create table public.app_settings (
  key         text primary key,
  value       jsonb not null,
  description text,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.officers(id)
);

create table public.signatories (
  id          uuid primary key default gen_random_uuid(),
  role_key    text not null,            -- mis. 'kepala', 'ppk', 'bendahara'
  full_name   text not null,
  nip         text,
  position    text,                     -- jabatan
  is_default  boolean not null default false,
  valid_from  date,
  valid_to    date,
  created_at  timestamptz not null default now()
);

create table public.document_templates (
  code        text primary key,         -- 'laporan_perjadin', 'kwitansi', ...
  name        text not null,
  description text,
  is_enabled  boolean not null default true,
  config      jsonb not null default '{}'::jsonb,
  sort_order  int not null default 0
);

create table public.generated_documents (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid references public.reports(id) on delete set null,
  template_code text not null references public.document_templates(code),
  format        text not null check (format in ('pdf', 'docx')),
  generated_by  uuid references public.officers(id),
  created_at    timestamptz not null default now()
);

create table public.audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references public.officers(id) on delete set null,
  action     text not null,             -- 'report.create', 'report.delete', 'officer.import', ...
  entity     text not null,
  entity_id  text,
  details    jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- KEAMANAN: RLS aktif & TANPA policy => anon/authenticated ditolak total.
-- Semua akses lewat server Next.js memakai service role key (bypass RLS).
-- Saat nanti memakai Supabase Auth, tambahkan policy per peran di sini.
-- ---------------------------------------------------------------------
alter table public.officers            enable row level security;
alter table public.activities          enable row level security;
alter table public.reports             enable row level security;
alter table public.report_stops        enable row level security;
alter table public.report_photos       enable row level security;
alter table public.app_settings        enable row level security;
alter table public.signatories         enable row level security;
alter table public.document_templates  enable row level security;
alter table public.generated_documents enable row level security;
alter table public.audit_log           enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- ---------------------------------------------------------------------
-- HAK AKSES server (service_role = kunci rahasia / secret key).
-- Sejak 30 Mei 2026 proyek Supabase BARU tidak lagi memberi hak otomatis pada tabel baru
-- di schema public → tanpa GRANT eksplisit, aplikasi gagal dengan "42501 permission denied".
-- anon/authenticated sengaja TIDAK diberi apa pun (lihat REVOKE di atas).
-- ---------------------------------------------------------------------
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables    in schema public to service_role;  -- termasuk view
grant usage, select                  on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables    to service_role;
alter default privileges in schema public grant usage, select                  on sequences to service_role;
