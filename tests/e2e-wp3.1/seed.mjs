import bcrypt from "/home/claude/perjadin/node_modules/bcryptjs/index.js";
import crypto from "node:crypto"; import fs from "node:fs";
const h = (p) => bcrypt.hashSync(p, 10), def = h("S3mangat");
const row = (id, identifier, name, role, hash, mcp, status = null, rank = null, active = true) =>
  ({ id, identifier, full_name: name, status, rank_group: rank, role, password_hash: hash, must_change_password: mcp, failed_attempts: 0, locked_until: null, is_active: active });
const rows = [
  row("00000000-0000-4000-8000-000000000001", "admin", "Administrator", "admin", h("AdminKuat#2027"), false),
  row("00000000-0000-4000-8000-000000000002", "adm2", "Admin Kedua", "admin", h("AdminDua#2027"), false),
  row("00000000-0000-4000-8000-000000000003", "S-0021", "Sari Wulandari", "petugas", h("RahasiaSari1"), false, "Mitra"),
  row("00000000-0000-4000-8000-000000000004", "S-0099", "Agus Nonaktif", "petugas", def, true, null, null, false),
];
for (let i = 1; i <= 58; i++) { const pns = i % 2 === 1; rows.push(row(crypto.randomUUID(), `P-${String(i).padStart(3, "0")}`, `Petugas ${String(i).padStart(3, "0")}`, "petugas", def, true, pns ? "PNS" : "Mitra", pns ? "III/a" : null)); }
fs.writeFileSync("/tmp/w31/seed.json", JSON.stringify(rows));
