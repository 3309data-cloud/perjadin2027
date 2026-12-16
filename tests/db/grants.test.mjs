import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import fs from "node:fs";
const P = "/home/claude/perjadin/supabase/";
async function fresh() {
  const db = new PGlite({ extensions: { pgcrypto } });
  // Meniru proyek Supabase BARU (sejak 30 Mei 2026): tanpa hak otomatis di schema public
  await db.exec(`create schema extensions; create schema auth; create table auth.users(id uuid primary key);
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges for role postgres in schema public revoke select, insert, update, delete on tables from anon, authenticated, service_role;
    alter default privileges for role postgres in schema public revoke usage, select on sequences from anon, authenticated, service_role;`);
  for (const f of ["migrations/0001_init.sql","migrations/0002_master_data_quota.sql","seed.sql"]) await db.exec(fs.readFileSync(P+f,"utf8"));
  return db;
}
async function probe(db, role) {
  const res = {};
  const run = async (name, sql) => { try { await db.exec(`set role ${role}; ${sql}; reset role;`); res[name] = "ok"; } catch (e) { await db.exec("reset role").catch(()=>{}); res[name] = "DITOLAK " + (e.message.match(/permission denied[^"]*"?[\w.]*"?/)?.[0] ?? e.message.slice(0,50)); } };
  await run("baca officers", "select count(*) from public.officers");
  await run("tulis audit_log (identity)", "insert into public.audit_log(action, entity) values ('t','t')");
  await run("baca view activities_with_status", "select * from public.activities_with_status");
  await run("baca view activity_quota_progress", "select * from public.activity_quota_progress");
  await run("tulis app_settings", "update public.app_settings set value = 'true'::jsonb where key = 'workflow.require_verification'");
  return res;
}
const db = await fresh();
console.log("service_role :", await probe(db, "service_role"));
console.log("anon         :", await probe(db, "anon"));
