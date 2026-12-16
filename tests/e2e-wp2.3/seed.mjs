import bcrypt from "/home/claude/perjadin/node_modules/bcryptjs/index.js";
import fs from "node:fs";
const h = (p) => bcrypt.hashSync(p, 10);
const mk = (id, identifier, name, role, pw, mcp, extra = {}) => ({ id, identifier, full_name: name, status: extra.status ?? null, rank_group: extra.rank ?? null, role,
  password_hash: h(pw), must_change_password: mcp, failed_attempts: 0, locked_until: null, is_active: extra.active ?? true });
fs.writeFileSync("/tmp/seed.json", JSON.stringify([
  mk("00000000-0000-4000-8000-000000000001", "admin", "Administrator", "admin", "S3mangat", true),
  mk("00000000-0000-4000-8000-000000000002", "199001012015011001", "Budi Santoso", "petugas", "S3mangat", true, { status: "PNS", rank: "III/a" }),
  mk("00000000-0000-4000-8000-000000000003", "S-0021", "Sari Wulandari", "petugas", "RahasiaSari1", false, { status: "Mitra" }),
  mk("00000000-0000-4000-8000-000000000004", "S-0099", "Agus Nonaktif", "petugas", "x1x1x1x1", false, { active: false }),
  mk("00000000-0000-4000-8000-000000000005", "S-0030", "Dewi Lestari", "petugas", "RahasiaDewi1", false, { status: "Mitra" }),
]));
