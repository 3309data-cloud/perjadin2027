import { PGlite } from "@electric-sql/pglite"; import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto"; import fs from "node:fs";
const P = "/home/claude/perjadin/supabase/"; const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(`create schema extensions; create schema auth; create table auth.users(id uuid primary key); create role anon; create role authenticated; create role service_role bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges for role postgres in schema public revoke select, insert, update, delete on tables from anon, authenticated, service_role;
  alter default privileges for role postgres in schema public revoke usage, select on sequences from anon, authenticated, service_role;`);
for (const f of ["migrations/0001_init.sql", "migrations/0002_master_data_quota.sql", "seed.sql"]) await db.exec(fs.readFileSync(P + f, "utf8"));
// data lama sebelum 0003: satu laporan harus ikut terisi created_by
await db.exec(`insert into officers(identifier,full_name,password_hash) values ('P1','Budi','x');
  insert into activities(name,start_date,end_date) values ('Survei A', current_date-3, current_date+3);
  insert into reports(officer_id,activity_id,report_date) select o.id,a.id,current_date from officers o, activities a where o.identifier='P1';`);
await db.exec(fs.readFileSync(P + "migrations/0003_ketua_tim_role.sql", "utf8"));
const q = async (s) => (await db.query(s)).rows;
console.log("enum user_role         :", (await q("select unnest(enum_range(null::user_role))::text v")).map((r) => r.v).join(", "));
await db.exec(`insert into officers(identifier,full_name,role,password_hash) values ('kt01','Ketua Tim Satu','ketua_tim','x')`);
console.log("insert role ketua_tim  : OK ->", (await q("select role::text from officers where identifier='kt01'"))[0].role);
console.log("created_by laporan lama:", (await q("select (created_by = officer_id) as terisi from reports"))[0].terisi);
await db.exec(`insert into districts(code,name) values ('010','SELO'); insert into villages(district_id,code,name) select id,'010001','JRAKAH' from districts where code='010'`);
try { await db.exec(`insert into villages(district_id,code,name) select id,'010001','DESA LAIN' from districts where code='010'`); console.log("BUG: kode desa ganda lolos"); } catch (e) { console.log("kode desa ganda ditolak:", e.message.slice(0, 55)); }
await db.exec(`insert into villages(district_id,name) select id,'TANPA KODE A' from districts; insert into villages(district_id,name) select id,'TANPA KODE B' from districts`);
console.log("desa tanpa kode (NULL) boleh banyak: OK");
for (const t of ["reports", "activities", "officers", "villages"]) { try { await db.exec(`set role service_role; select count(*) from public.${t}; reset role;`); } catch (e) { await db.exec("reset role"); console.log("service_role ditolak di", t); } }
console.log("service_role baca/tulis kolom baru:", await db.exec(`set role service_role; update public.reports set created_by = (select id from public.officers where identifier='kt01'); reset role;`).then(() => "OK").catch((e) => "DITOLAK " + e.message));
const rls = (await q(`select count(*)::int n from pg_tables where schemaname='public' and not rowsecurity`))[0].n; console.log("tabel tanpa RLS:", rls);
