import bcrypt from "/home/claude/perjadin/node_modules/bcryptjs/index.js"; import crypto from "node:crypto"; import fs from "node:fs";
const h = (p) => bcrypt.hashSync(p, 10), def = h("S3mangat");
const row = (id, identifier, name, role, hash, mcp, status = null) => ({ id, identifier, full_name: name, status, rank_group: null, role, password_hash: hash, must_change_password: mcp, failed_attempts: 0, locked_until: null, is_active: true });
const rows = [
  row("00000000-0000-4000-8000-000000000001", "admin", "Administrator", "admin", h("AdminKuat#2027"), false),
  row("00000000-0000-4000-8000-000000000002", "kt01", "Ketua Tim Satu", "ketua_tim", h("KetuaTim#2027"), false, "PNS"),
  row("00000000-0000-4000-8000-000000000003", "S-0021", "Sari Wulandari", "petugas", h("RahasiaSari1"), false, "Mitra"),
];
for (let i = 1; i <= 5; i++) rows.push(row(crypto.randomUUID(), `P-00${i}`, `Petugas 00${i}`, "petugas", def, true, "Mitra"));
fs.writeFileSync("/tmp/wkt/seed.json", JSON.stringify(rows));
