import assert from "node:assert/strict";
import http from "node:http";
import { spawnSync, spawn } from "node:child_process";
import { checkEnv, classifyDb, classifyDrive, TABLES } from "/home/claude/perjadin/scripts/check-setup.mjs";

// ---------- unit: checkEnv ----------
const good = { SUPABASE_URL: "https://abcdefgh.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_" + "a".repeat(30), SESSION_SECRET: "x".repeat(48),
  DEFAULT_OFFICER_PASSWORD: "S3mangat", GOOGLE_CLIENT_ID: "123-abc.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "GOCSPX-" + "b".repeat(20),
  GOOGLE_REFRESH_TOKEN: "1//" + "c".repeat(40), GOOGLE_DRIVE_ROOT_FOLDER_ID: "1AbCdEfGhIjKlMnOpQrStUvWxYz", APP_TIMEZONE: "Asia/Jakarta" };
const lv = (env) => checkEnv(env).filter(f => f.level === "fail").map(f => f.name);
assert.deepEqual(lv(good), [], "env benar tidak boleh gagal");
const bad = (patch) => lv({ ...good, ...patch });
assert.ok(bad({ SUPABASE_SECRET_KEY: "sb_publishable_" + "a".repeat(30) }).includes("SUPABASE_SECRET_KEY"));
const anon = "eyJhbGciOiJIUzI1NiJ9." + Buffer.from(JSON.stringify({ role: "anon" })).toString("base64url") + ".sig";
assert.ok(bad({ SUPABASE_SECRET_KEY: anon }).includes("SUPABASE_*_KEY"));
const svc = "eyJhbGciOiJIUzI1NiJ9." + Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url") + ".sig";
assert.deepEqual(lv({ ...good, SUPABASE_SECRET_KEY: "", SUPABASE_SERVICE_ROLE_KEY: svc }), []);   // kunci lama: hanya peringatan
assert.ok(checkEnv({ ...good, SUPABASE_SECRET_KEY: "", SUPABASE_SERVICE_ROLE_KEY: svc }).some(f => f.level === "warn"));
assert.ok(bad({ SUPABASE_URL: "https://abcdefgh.supabase.co/rest/v1/" }).includes("SUPABASE_URL"));
assert.ok(bad({ SUPABASE_URL: "abcdefgh.supabase.co" }).includes("SUPABASE_URL"));
assert.ok(bad({ SESSION_SECRET: "pendek" }).includes("SESSION_SECRET"));
assert.ok(bad({ GOOGLE_DRIVE_ROOT_FOLDER_ID: "https://drive.google.com/drive/folders/1Abc" }).includes("GOOGLE_DRIVE_ROOT_FOLDER_ID"));
assert.ok(bad({ GOOGLE_REFRESH_TOKEN: "" }).includes("GOOGLE_REFRESH_TOKEN"));
assert.ok(bad({ APP_TIMEZONE: "Jakarta/Asia" }).includes("APP_TIMEZONE"));
assert.deepEqual(lv({ ...good, APP_TIMEZONE: "" }), []);   // kosong = default
const serialized = JSON.stringify(checkEnv(good));
for (const secret of [good.SUPABASE_SECRET_KEY, good.SESSION_SECRET, good.GOOGLE_CLIENT_SECRET, good.GOOGLE_REFRESH_TOKEN]) assert.ok(!serialized.includes(secret), "rahasia bocor di output");
console.log("checkEnv OK (13 skenario, tak ada rahasia bocor)");

// ---------- unit: classifyDb / classifyDrive ----------
assert.equal(classifyDb({ error: { code: "42501", message: "permission denied for table officers" }, status: 403 }).kind, "grant");
assert.equal(classifyDb({ error: { code: "PGRST205", message: "Could not find the table 'public.reports' in the schema cache" }, status: 404 }).kind, "missing");
assert.equal(classifyDb({ error: { message: "Invalid API key" }, status: 401 }).kind, "key");
assert.equal(classifyDb({ error: { message: "TypeError: fetch failed" }, status: 0 }).kind, "network");
assert.ok(classifyDb({ error: null, status: 200 }).ok);
assert.match(classifyDrive({ message: "invalid_grant", response: { data: { error: "invalid_grant" } } }), /Publish/);
assert.match(classifyDrive({ message: "invalid_client" }), /Client ID/);
assert.match(classifyDrive({ code: 404, message: "File not found: abc" }), /drive\.file/);
assert.match(classifyDrive({ message: "Google Drive API has not been used in project 123" }), /Enable/);
assert.match(classifyDrive({ message: "getaddrinfo ENOTFOUND oauth2.googleapis.com" }), /internet/);
console.log("classifyDb / classifyDrive OK");

// ---------- integrasi: server PostgREST tiruan ----------
function mock(mode) {
  return http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); const t = u.pathname.split("/").pop();
    const send = (s, b) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(b)); };
    if (mode === "badkey") return send(401, { message: "Invalid API key" });
    if (mode === "nomigrasi") return send(404, { code: "PGRST205", message: `Could not find the table 'public.${t}' in the schema cache` });
    if (mode === "nogrant") return send(403, { code: "42501", message: `permission denied for table ${t}` });
    if (mode === "partial" && ["reports", "purposes"].includes(t)) return send(404, { code: "PGRST205", message: `Could not find the table 'public.${t}' in the schema cache` });
    if (req.method === "POST" && t === "audit_log") return send(201, { id: 99 });
    if (req.method === "DELETE") return send(204, null);
    if (t === "officers" && u.searchParams.get("identifier")) return send(200, { role: "admin", must_change_password: true });
    if (t === "app_settings") return send(200, [1, 2, 3, 4, 5].map(i => ({ key: "k" + i })));
    if (t === "document_templates" && u.searchParams.get("code")) return send(200, { code: "laporan_perjadin" });
    return send(200, [{}]);
  });
}
async function run(mode, extra = {}) {
  const srv = mock(mode); await new Promise(r => srv.listen(0, r));
  const env = { ...process.env, ...good, SUPABASE_URL: `http://127.0.0.1:${srv.address().port}`, ...extra };
  const p = spawn("node", ["scripts/check-setup.mjs"], { env, cwd: "/home/claude/perjadin" });
  let out = ""; p.stdout.on("data", d => out += d); p.stderr.on("data", d => out += d);
  const code = await new Promise(r => p.on("close", r)); srv.close();
  return { out, code };
}
const section = (out) => out.split("[2/3] Supabase")[1].split("[3/3]")[0];
let r = await run("ok");
assert.match(section(r.out), /17 tabel\/view dapat dibaca/); assert.match(section(r.out), /admin awal ada \(masih password awal/);
assert.match(section(r.out), /data awal lengkap/); assert.match(section(r.out), /uji tulis & hapus/);
console.log("mock 'sehat'      :", section(r.out).trim().split("\n").map(s => s.trim()).join(" | ").slice(0, 230));
r = await run("nomigrasi"); assert.match(section(r.out), /Tabel\/view belum ada \(17\/17\)/); assert.match(section(r.out), /Jalankan 0001/);
console.log("mock 'tanpa migrasi':", section(r.out).trim().split("\n").map(s => s.trim()).join(" | ").slice(0, 200));
r = await run("nogrant"); assert.match(section(r.out), /service_role ditolak \(17\/17\)/); assert.match(section(r.out), /GRANT/);
r = await run("partial"); assert.match(section(r.out), /belum ada \(2\/17\): purposes, reports/);
console.log("mock 'sebagian'   :", section(r.out).trim().split("\n").map(s => s.trim()).join(" | ").slice(0, 200));
r = await run("badkey"); assert.match(section(r.out), /koneksi\/kunci ke Supabase gagal/); assert.match(section(r.out), /sb_secret_/);
r = await run("ok", { SUPABASE_URL: "http://127.0.0.1:1" }); assert.match(section(r.out), /Tidak bisa menjangkau SUPABASE_URL/);
r = await run("ok", { SUPABASE_SECRET_KEY: "sb_publishable_" + "z".repeat(30) }); assert.match(r.out, /kunci PUBLISHABLE/); assert.match(section(r.out), /dilewati/); assert.equal(r.code, 1);
r = await run("ok"); assert.equal(r.code, 1, "Drive palsu → exit code 1");
for (const secret of [good.SUPABASE_SECRET_KEY, good.SESSION_SECRET, good.GOOGLE_CLIENT_SECRET, good.GOOGLE_REFRESH_TOKEN]) assert.ok(!r.out.includes(secret), "rahasia bocor di output skrip");
console.log("integrasi (7 skenario Supabase tiruan) OK; exit code 1 bila ada masalah; rahasia tidak bocor di output");
console.log("\n--- cuplikan bagian Drive (sandbox tanpa akses Google, kredensial palsu) ---\n" + r.out.split("[3/3] Google Drive")[1]);
