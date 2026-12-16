// Pemeriksaan setup: npm run check:setup   (membaca .env.local; TIDAK pernah mencetak rahasia, hanya awalan + panjang)
import { createClient } from "@supabase/supabase-js";
import { google } from "googleapis";
import { Readable } from "node:stream";
import { pathToFileURL } from "node:url";

export const TABLES = [
  ["officers", "id"], ["activities", "id"], ["activity_officers", "activity_id"], ["activity_purposes", "activity_id"],
  ["purposes", "id"], ["districts", "id"], ["villages", "id"], ["reports", "id"], ["report_stops", "id"], ["report_photos", "id"],
  ["app_settings", "key"], ["signatories", "id"], ["document_templates", "code"], ["generated_documents", "id"], ["audit_log", "id"],
  ["activities_with_status", "id"], ["activity_quota_progress", "activity_id"],
];

const mask = (v) => (v.length > 12 ? `${v.slice(0, 8)}… (${v.length} karakter)` : `(${v.length} karakter)`);
const jwtRole = (k) => { try { return JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()).role; } catch { return undefined; } };

/** Periksa isi variabel. Mengembalikan [{level:'ok'|'warn'|'fail', name, msg, hint?}] */
export function checkEnv(env) {
  const out = [];
  const add = (level, name, msg, hint) => out.push({ level, name, msg, hint });
  const get = (k) => (env[k] ?? "").trim();

  const url = get("SUPABASE_URL");
  if (!url) add("fail", "SUPABASE_URL", "kosong", "Dashboard Supabase → tombol Connect (atau Settings → API).");
  else if (!/^https?:\/\//.test(url)) add("fail", "SUPABASE_URL", "harus diawali https://", "Contoh: https://abcdefgh.supabase.co");
  else if (/\/rest\/v1|\/auth\/v1/.test(url) || /supabase\.co\/.+/.test(url.replace(/\/$/, ""))) add("fail", "SUPABASE_URL", "mengandung jalur tambahan", "Pakai alamat dasarnya saja: https://<ref>.supabase.co (tanpa /rest/v1).");
  else add("ok", "SUPABASE_URL", url);

  const sec = get("SUPABASE_SECRET_KEY"), legacy = get("SUPABASE_SERVICE_ROLE_KEY"), key = sec || legacy;
  if (!key) add("fail", "SUPABASE_SECRET_KEY", "kosong", "Settings → API Keys → tab 'Publishable and secret API keys' → salin secret key (sb_secret_...).");
  else if (key.startsWith("sb_publishable_")) add("fail", "SUPABASE_SECRET_KEY", "ini kunci PUBLISHABLE, bukan secret", "Salin yang berawalan sb_secret_ dari halaman yang sama.");
  else if (key.startsWith("eyJ") && jwtRole(key) === "anon") add("fail", "SUPABASE_*_KEY", "ini kunci 'anon', bukan 'service_role'", "Pakai secret key (sb_secret_...) dari Settings → API Keys.");
  else if (key.startsWith("sb_secret_")) add("ok", "SUPABASE_SECRET_KEY", mask(key));
  else if (key.startsWith("eyJ")) add("warn", "SUPABASE_SERVICE_ROLE_KEY", `${mask(key)} — kunci lama (legacy)`, "Supabase menghentikan kunci lama di akhir 2026. Ganti ke sb_secret_... dan isi SUPABASE_SECRET_KEY.");
  else if (key.length < 20) add("fail", "SUPABASE_SECRET_KEY", "terlalu pendek, kemungkinan tidak lengkap", "Salin ulang seluruh kunci.");
  else add("warn", "SUPABASE_SECRET_KEY", `${mask(key)} — format tidak dikenali`);

  const ss = get("SESSION_SECRET");
  if (ss.length < 32) add("fail", "SESSION_SECRET", ss ? `hanya ${ss.length} karakter (minimal 32)` : "kosong", `Buat: node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`);
  else add("ok", "SESSION_SECRET", mask(ss));

  const dp = get("DEFAULT_OFFICER_PASSWORD");
  dp.length >= 6 ? add("ok", "DEFAULT_OFFICER_PASSWORD", `(${dp.length} karakter)`) : add("fail", "DEFAULT_OFFICER_PASSWORD", "kosong/kurang dari 6 karakter");

  const cid = get("GOOGLE_CLIENT_ID");
  if (!cid) add("fail", "GOOGLE_CLIENT_ID", "kosong", "Google Auth Platform → Clients → buat client tipe Desktop app.");
  else add(cid.endsWith(".apps.googleusercontent.com") ? "ok" : "warn", "GOOGLE_CLIENT_ID", cid.endsWith(".apps.googleusercontent.com") ? mask(cid) : "tidak berakhiran .apps.googleusercontent.com — pastikan salinannya lengkap");
  const cs = get("GOOGLE_CLIENT_SECRET");
  !cs ? add("fail", "GOOGLE_CLIENT_SECRET", "kosong") : add(cs.startsWith("GOCSPX-") ? "ok" : "warn", "GOOGLE_CLIENT_SECRET", cs.startsWith("GOCSPX-") ? mask(cs) : `${mask(cs)} — biasanya berawalan GOCSPX-`);
  const rt = get("GOOGLE_REFRESH_TOKEN");
  !rt ? add("fail", "GOOGLE_REFRESH_TOKEN", "kosong", "Jalankan: npm run google:auth (setelah app di-Publish).") : add(rt.startsWith("1//") ? "ok" : "warn", "GOOGLE_REFRESH_TOKEN", rt.startsWith("1//") ? mask(rt) : `${mask(rt)} — biasanya berawalan 1//`);
  const fid = get("GOOGLE_DRIVE_ROOT_FOLDER_ID");
  if (!fid) add("fail", "GOOGLE_DRIVE_ROOT_FOLDER_ID", "kosong", "Dicetak oleh npm run google:auth.");
  else if (/[\s/:]/.test(fid)) add("fail", "GOOGLE_DRIVE_ROOT_FOLDER_ID", "berisi spasi/URL", "Isi hanya ID-nya (bagian setelah /folders/), atau pakai nilai dari npm run google:auth.");
  else add("ok", "GOOGLE_DRIVE_ROOT_FOLDER_ID", mask(fid));

  const tz = get("APP_TIMEZONE") || "Asia/Jakarta";
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); add("ok", "APP_TIMEZONE", tz); } catch { add("fail", "APP_TIMEZONE", `'${tz}' bukan zona waktu valid`, "Gunakan Asia/Jakarta."); }
  return out;
}

/** Klasifikasi hasil query supabase-js ({error,status}) → {ok} | {kind,hint} */
export function classifyDb({ error, status } = {}) {
  if (!error) return { ok: true };
  const code = error.code ?? "", msg = error.message ?? "";
  if (code === "42501" || /permission denied/i.test(msg)) return { kind: "grant", hint: "Hak service_role belum diberikan. Jalankan ulang migrasi versi terbaru (di akhir 0001/0002 ada bagian GRANT)." };
  if (code === "PGRST205" || code === "42P01" || /could not find the (table|relation)|does not exist/i.test(msg)) return { kind: "missing", hint: "Tabel/view belum ada. Jalankan 0001_init.sql lalu 0002_master_data_quota.sql di SQL Editor." };
  if (status === 401 || /invalid api key|invalid jwt|jwt/i.test(msg)) return { kind: "key", hint: "Kunci ditolak. Pakai secret key (sb_secret_...) dari Settings → API Keys, dan pastikan tidak terpotong." };
  if (!status || /fetch failed|ENOTFOUND|ECONNREFUSED|EAI_AGAIN|network|timeout/i.test(msg)) return { kind: "network", hint: "Tidak bisa menjangkau SUPABASE_URL. Periksa alamatnya dan koneksi internet; proyek gratis yang dijeda harus di-restore dulu di dashboard." };
  return { kind: "other", hint: `${code ? code + ": " : ""}${msg}` };
}

/** Klasifikasi galat Google → pesan tindakan */
export function classifyDrive(e) {
  const msg = String(e?.response?.data?.error_description ?? e?.response?.data?.error?.message ?? e?.message ?? e);
  const status = e?.code ?? e?.response?.status;
  if (/ENOTFOUND|ECONNREFUSED|EAI_AGAIN|fetch failed|network|ETIMEDOUT|timeout/i.test(msg)) return "Tidak bisa menjangkau Google. Periksa koneksi internet.";
  if (/invalid_grant/i.test(msg) || /invalid_grant/i.test(String(e?.response?.data?.error))) return "Refresh token ditolak (dicabut/kedaluwarsa). Pastikan app sudah di-Publish (In production), lalu jalankan ulang: npm run google:auth.";
  if (/invalid_client|unauthorized_client/i.test(msg)) return "Client ID/Secret salah, atau bukan dari project Google yang sama dengan token. Samakan lalu jalankan ulang npm run google:auth.";
  if (/has not been used in project|accessNotConfigured|SERVICE_DISABLED|Drive API has not been/i.test(msg)) return "Google Drive API belum di-Enable di project Cloud (APIs & Services → Library → Google Drive API → Enable).";
  if (/storageQuotaExceeded/i.test(msg)) return "Penyimpanan Google Drive penuh.";
  if (String(status) === "404" || /file not found|\bnotFound\b/.test(msg)) return "Folder root tidak ditemukan/tidak bisa diakses. Scope drive.file hanya melihat folder buatan aplikasi: pakai ID dari npm run google:auth, dengan akun Google yang sama.";
  return msg.slice(0, 200);
}

async function main() {
  const E = process.env; let fails = 0, warns = 0;
  const P = (level, text, hint) => {
    const icon = { ok: "✓", warn: "⚠", fail: "✗", info: "·" }[level];
    console.log(`  ${icon} ${text}`); if (hint) console.log(`      → ${hint}`);
    if (level === "fail") fails++; if (level === "warn") warns++;
  };
  console.log("\nPERJADIN – pemeriksaan setup (rahasia tidak pernah dicetak)\n\n[1/3] Environment");
  const env = checkEnv(E);
  for (const f of env) P(f.level, `${f.name.padEnd(30)} ${f.msg}`, f.hint);
  const bad = (names) => env.some((f) => f.level === "fail" && names.some((n) => f.name.startsWith(n)));

  console.log("\n[2/3] Supabase");
  if (bad(["SUPABASE"])) P("fail", "dilewati: perbaiki variabel Supabase di atas dulu.");
  else {
    const sb = createClient(E.SUPABASE_URL.trim(), (E.SUPABASE_SECRET_KEY || E.SUPABASE_SERVICE_ROLE_KEY).trim(), { auth: { persistSession: false, autoRefreshToken: false } });
    const res = await Promise.all(TABLES.map(async ([t, c]) => ({ t, r: classifyDb(await sb.from(t).select(c).limit(1)) })));
    const failed = res.filter((x) => !x.r.ok);
    const fatal = failed.find((x) => x.r.kind === "key" || x.r.kind === "network" || x.r.kind === "other");
    if (fatal) P("fail", "koneksi/kunci ke Supabase gagal", fatal.r.hint);
    else {
      for (const kind of ["missing", "grant"]) {
        const g = failed.filter((x) => x.r.kind === kind);
        if (g.length) P("fail", `${kind === "missing" ? "Tabel/view belum ada" : "service_role ditolak"} (${g.length}/${TABLES.length}): ${g.map((x) => x.t).join(", ")}`, g[0].r.hint);
      }
      if (!failed.length) {
        P("ok", `${TABLES.length} tabel/view dapat dibaca oleh service_role`);
        const adm = await sb.from("officers").select("role,must_change_password").eq("identifier", "admin").maybeSingle();
        if (adm.error) P("fail", "gagal membaca admin awal", classifyDb(adm).hint);
        else if (!adm.data) P("fail", "admin awal belum ada", "Jalankan supabase/seed.sql di SQL Editor.");
        else P(adm.data.role === "admin" ? "ok" : "fail", `admin awal ada${adm.data.must_change_password ? " (masih password awal — ganti saat login pertama)" : ""}`);
        const st = await sb.from("app_settings").select("key");
        const tp = await sb.from("document_templates").select("code").eq("code", "laporan_perjadin").maybeSingle();
        (st.data?.length ?? 0) >= 5 && tp.data ? P("ok", `data awal lengkap (${st.data.length} pengaturan, template laporan_perjadin)`) : P("fail", "data awal (seed) belum lengkap", "Jalankan supabase/seed.sql.");
        const ins = await sb.from("audit_log").insert({ action: "setup.check", entity: "setup" }).select("id").single();
        if (ins.error) P("fail", "uji TULIS ke database gagal", classifyDb(ins).hint);
        else { await sb.from("audit_log").delete().eq("id", ins.data.id); P("ok", "uji tulis & hapus ke database berhasil"); }
      }
    }
  }

  console.log("\n[3/3] Google Drive");
  if (bad(["GOOGLE"])) P("fail", "dilewati: perbaiki variabel Google di atas dulu.");
  else {
    const auth = new google.auth.OAuth2(E.GOOGLE_CLIENT_ID.trim(), E.GOOGLE_CLIENT_SECRET.trim());
    auth.setCredentials({ refresh_token: E.GOOGLE_REFRESH_TOKEN.trim() });
    const drive = google.drive({ version: "v3", auth });
    const opt = { timeout: 25000 }, root = E.GOOGLE_DRIVE_ROOT_FOLDER_ID.trim();
    let testId = null;
    try {
      const f = await drive.files.get({ fileId: root, fields: "id,name,mimeType,trashed" }, opt);
      if (f.data.mimeType !== "application/vnd.google-apps.folder" || f.data.trashed) P("fail", `ID itu bukan folder aktif (${f.data.mimeType}${f.data.trashed ? ", di tempat sampah" : ""})`);
      else {
        P("ok", `folder root terbaca: "${f.data.name}"`);
        const c = await drive.files.create({ requestBody: { name: `_cek-setup-${Date.now()}.txt`, parents: [root] }, media: { mimeType: "text/plain", body: Readable.from(["cek setup perjadin"]) }, fields: "id" }, opt);
        testId = c.data.id; P("ok", "uji unggah file ke folder berhasil");
        await drive.files.delete({ fileId: testId }, opt); testId = null; P("ok", "uji hapus file berhasil");
      }
      try {
        const a = await drive.about.get({ fields: "user(emailAddress),storageQuota(limit,usage)" }, opt);
        const gb = (n) => (Number(n) / 1024 ** 3).toFixed(2);
        P("info", `akun Drive: ${a.data.user?.emailAddress ?? "?"} — terpakai ${gb(a.data.storageQuota?.usage ?? 0)} GB${a.data.storageQuota?.limit ? ` dari ${gb(a.data.storageQuota.limit)} GB` : ""}`);
      } catch { /* informasi tambahan saja */ }
    } catch (e) { P("fail", "Google Drive gagal", classifyDrive(e)); if (testId) await drive.files.delete({ fileId: testId }).catch(() => {}); }
  }

  console.log(`\nHasil: ${fails ? `BELUM SIAP — ${fails} masalah${warns ? `, ${warns} peringatan` : ""}` : `SIAP ✔${warns ? ` (${warns} peringatan)` : ""}`}\n`);
  process.exit(fails ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main().catch((e) => { console.error("Galat tak terduga:", e?.message ?? e); process.exit(2); });
