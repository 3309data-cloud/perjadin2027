import assert from "node:assert/strict";
import { can, isStaff, homeFor, isAdminOnlyPath, canModifyReport, canDeleteReport, canViewReport, ROLE_LABEL } from "/home/claude/perjadin/src/lib/auth/permissions.ts";
const ADM = { officerId: "A", role: "admin", scope: "full" } as const, KT = { officerId: "K", role: "ketua_tim", scope: "full" } as const;
const PD = { officerId: "P", role: "petugas", scope: "draft" } as const, PF = { officerId: "P", role: "petugas", scope: "full" } as const;
const rep = (o: Partial<{ officer_id: string; created_by: string | null; status: any; deleted_at: string | null }> = {}) => ({ officer_id: "P", created_by: "P", status: "submitted" as const, deleted_at: null, ...o });
const ok = (v: any) => assert.equal(v.ok, true, JSON.stringify(v)); const code = (v: any, c: string) => { assert.equal(v.ok, false); assert.equal(v.code, c, JSON.stringify(v)); };

// matriks izin
for (const p of ["officers.manage", "master.manage", "settings.manage", "audit.view", "reports.verify"] as const) { assert.ok(can("admin", p)); assert.ok(!can("ketua_tim", p), "ketua tim TIDAK boleh " + p); assert.ok(!can("petugas", p)); }
for (const p of ["activities.manage", "reports.viewAll", "reports.createForOthers", "reports.deleteAny", "monitoring.view"] as const) { assert.ok(can("admin", p) && can("ketua_tim", p), p); assert.ok(!can("petugas", p)); }
assert.deepEqual([isStaff("admin"), isStaff("ketua_tim"), isStaff("petugas")], [true, true, false]);
assert.deepEqual([homeFor("admin"), homeFor("ketua_tim"), homeFor("petugas")], ["/admin/dashboard", "/admin/dashboard", "/beranda"]);
for (const p of ["/admin/petugas", "/admin/petugas/x", "/admin/wilayah", "/admin/tujuan", "/admin/pengaturan", "/admin/audit"]) assert.ok(isAdminOnlyPath(p), p);
for (const p of ["/admin/dashboard", "/admin/kegiatan", "/admin/laporan", "/admin/monitoring", "/admin/petugasx", "/beranda"]) assert.ok(!isAdminOnlyPath(p), p);
assert.equal(ROLE_LABEL.ketua_tim, "Ketua Tim");

// ubah laporan
ok(canModifyReport(rep(), ADM)); ok(canModifyReport(rep({ status: "verified" }), ADM));
ok(canModifyReport(rep({ created_by: "K" }), KT));                                    // dibuat ketua tim atas nama petugas
code(canModifyReport(rep({ created_by: "K", status: "verified" }), KT), "locked");
code(canModifyReport(rep(), KT), "forbidden");                                        // milik petugas, bukan buatannya
code(canModifyReport(rep({ created_by: "A" }), KT), "forbidden");                    // dibuat admin
ok(canModifyReport(rep({ officer_id: "K", created_by: "K", status: "submitted" }), KT)); // laporan miliknya sendiri (ketua tim juga bisa bepergian)
ok(canModifyReport(rep({ status: "draft" }), PD)); code(canModifyReport(rep(), PD), "password_required"); ok(canModifyReport(rep(), PF));
code(canModifyReport(rep({ status: "verified" }), PF), "locked"); code(canModifyReport(rep({ officer_id: "X" }), PF), "forbidden");
code(canModifyReport(rep({ deleted_at: "2026-01-01" }), ADM), "not_found");
// hapus laporan
ok(canDeleteReport(rep(), ADM)); ok(canDeleteReport(rep({ status: "verified" }), ADM));
ok(canDeleteReport(rep(), KT)); ok(canDeleteReport(rep({ status: "draft", created_by: "A" }), KT));   // "hapus laporan petugas" — siapa pun pembuatnya
code(canDeleteReport(rep({ status: "verified" }), KT), "locked");
code(canDeleteReport(rep({ officer_id: "K", created_by: "K", status: "verified" }), KT), "locked");     // miliknya sendiri & verified → aturan pemilik
ok(canDeleteReport(rep({ status: "draft" }), PD)); code(canDeleteReport(rep(), PD), "password_required"); ok(canDeleteReport(rep(), PF));
code(canDeleteReport(rep({ officer_id: "X" }), PF), "forbidden"); code(canDeleteReport(rep({ officer_id: "X" }), PD), "forbidden");
code(canDeleteReport(rep({ deleted_at: "2026" }), KT), "not_found");
// lihat
assert.ok(canViewReport(rep(), PD) && canViewReport(rep(), KT) && canViewReport(rep(), ADM)); assert.ok(!canViewReport(rep({ officer_id: "X" }), PF));
console.log("permissions: matriks izin + kebijakan ubah/hapus/lihat laporan OK");
