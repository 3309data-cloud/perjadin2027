-- =====================================================================
-- 0002: Master data (tujuan kegiatan, kecamatan, desa), peserta kegiatan + jatah
-- Aman dijalankan setelah 0001 (belum ada data laporan yang perlu dimigrasi).
-- =====================================================================

-- ---------- Master Tujuan Kegiatan (diisi admin) ----------
create table public.purposes (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  is_active  boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Master Wilayah (diisi admin / impor CSV) ----------
create table public.districts (            -- Kecamatan
  id         uuid primary key default gen_random_uuid(),
  code       text unique,                  -- kode, mis. "010" (dulu prefix angka di nama kecamatan)
  name       text not null unique,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.villages (              -- Desa/Kelurahan
  id          uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts(id) on delete restrict,
  code        text,
  name        text not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (district_id, name)
);
create index villages_district_idx on public.villages (district_id);

-- ---------- Kegiatan: ubah ke master tujuan + aturan peserta/jatah ----------
drop view public.activities_with_status;     -- view membeku pada kolom lama; dibuat ulang di bawah

alter table public.activities drop column purpose_options;
alter table public.activities
  add column participant_mode     text not null default 'restricted' check (participant_mode in ('open','restricted')),
  add column quota_enforcement    text not null default 'warn'       check (quota_enforcement in ('off','warn','block')),
  add column budget_code_audited  text;       -- kode "Anggaran/Kegiatan Diperiksa" (dulu hardcode 054)

create table public.activity_purposes (      -- tujuan yang boleh dipilih pada kegiatan; kosong = semua tujuan aktif
  activity_id uuid not null references public.activities(id) on delete cascade,
  purpose_id  uuid not null references public.purposes(id)   on delete restrict,
  primary key (activity_id, purpose_id)
);

create table public.activity_officers (      -- peserta + jatah perjalanan per petugas
  activity_id uuid not null references public.activities(id) on delete cascade,
  officer_id  uuid not null references public.officers(id)   on delete restrict,
  quota       int  not null default 0 check (quota >= 0),
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (activity_id, officer_id)
);
create index activity_officers_officer_idx on public.activity_officers (officer_id);
create trigger trg_activity_officers_updated before update on public.activity_officers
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

-- ---------- Laporan & lokasi: teks bebas → referensi master ----------
alter table public.reports drop column purpose;
alter table public.reports add column purpose_id uuid references public.purposes(id);
create index reports_purpose_idx on public.reports (purpose_id);

alter table public.report_stops drop column village;
alter table public.report_stops drop column district;
alter table public.report_stops
  add column district_id uuid references public.districts(id),   -- wajib diisi oleh aplikasi (zod)
  add column village_id  uuid references public.villages(id);
create index report_stops_district_idx on public.report_stops (district_id);
create index report_stops_village_idx  on public.report_stops (village_id);

-- ---------- Monitoring jatah: siapa sudah/belum membuat laporan ----------
create view public.activity_quota_progress with (security_invoker = true) as
select ao.activity_id, ao.officer_id, o.identifier, o.full_name, ao.quota,
       count(r.id) filter (where r.status <> 'draft')  as submitted_count,
       count(r.id) filter (where r.status =  'draft')  as draft_count,
       count(r.id)                                     as total_count,
       ao.quota - count(r.id) filter (where r.status <> 'draft') as remaining
from public.activity_officers ao
join public.officers o on o.id = ao.officer_id
left join public.reports r
       on r.activity_id = ao.activity_id and r.officer_id = ao.officer_id and r.deleted_at is null
group by ao.activity_id, ao.officer_id, o.identifier, o.full_name, ao.quota;

-- ---------- Keamanan (WAJIB di setiap migrasi yang membuat tabel baru) ----------
alter table public.purposes           enable row level security;
alter table public.districts          enable row level security;
alter table public.villages           enable row level security;
alter table public.activity_purposes  enable row level security;
alter table public.activity_officers  enable row level security;
revoke all on all tables    in schema public from anon, authenticated;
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
