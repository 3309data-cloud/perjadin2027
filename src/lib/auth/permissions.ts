// Matriks izin & kebijakan laporan. MURNI (tanpa import runtime) → aman di Edge/middleware, klien, server, dan bisa diuji langsung.
// SATU-SATUNYA tempat aturan "siapa boleh apa" (MASTERPLAN §3). Route/halaman memanggil di sini, bukan membandingkan peran sendiri.

export type Role = "admin" | "ketua_tim" | "petugas";
export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", ketua_tim: "Ketua Tim", petugas: "Petugas" };
export const ROLES: Role[] = ["petugas", "ketua_tim", "admin"];

export type Permission =
  | "officers.manage"          // kelola petugas, impor, reset password, peran
  | "master.manage"            // master tujuan & wilayah
  | "settings.manage"          // kop surat, penandatangan, flag
  | "audit.view"
  | "reports.verify"
  | "activities.manage"        // tambah kegiatan, atur periode/tujuan/peserta/jatah
  | "reports.viewAll"
  | "reports.createForOthers"  // membuat laporan atas nama petugas
  | "reports.deleteAny"        // menghapus (soft) laporan petugas
  | "monitoring.view";

const ALL: Permission[] = ["officers.manage", "master.manage", "settings.manage", "audit.view", "reports.verify",
  "activities.manage", "reports.viewAll", "reports.createForOthers", "reports.deleteAny", "monitoring.view"];
const KETUA: Permission[] = ["activities.manage", "reports.viewAll", "reports.createForOthers", "reports.deleteAny", "monitoring.view"];

const MATRIX: Record<Role, ReadonlySet<Permission>> = { admin: new Set(ALL), ketua_tim: new Set(KETUA), petugas: new Set() };

export const can = (role: Role, p: Permission) => MATRIX[role].has(p);
export const isStaff = (role: Role) => role !== "petugas";                    // admin & ketua tim: wajib password, masuk area /admin
export const homeFor = (role: Role) => (isStaff(role) ? "/admin/dashboard" : "/beranda");

/** Halaman /admin yang HANYA untuk admin (ketua tim diarahkan ke dashboard). */
export const ADMIN_ONLY_PATHS = ["/admin/petugas", "/admin/wilayah", "/admin/tujuan", "/admin/pengaturan", "/admin/audit"];
export const isAdminOnlyPath = (path: string) => ADMIN_ONLY_PATHS.some((p) => path === p || path.startsWith(p + "/"));

// ---------- Kebijakan laporan ----------
export interface PolicyReport { officer_id: string; created_by: string | null; status: "draft" | "submitted" | "needs_revision" | "verified"; deleted_at: string | null }
export interface PolicySession { officerId: string; role: Role; scope: "draft" | "full" }
export type Verdict = { ok: true } | { ok: false; status: number; code: string; message: string };

const OK: Verdict = { ok: true };
const no = (status: number, code: string, message: string): Verdict => ({ ok: false, status, code, message });
const NOT_FOUND = no(404, "not_found", "Laporan tidak ditemukan.");

/** Pemilik (petugas, atau siapa pun untuk laporannya sendiri): draft bebas; yang sudah dikirim butuh password; verified terkunci. */
function ownerRules(r: PolicyReport, s: PolicySession): Verdict {
  if (r.status === "verified") return no(403, "locked", "Laporan sudah diverifikasi. Hubungi admin untuk mengubahnya.");
  if (r.status !== "draft" && s.scope !== "full") return no(403, "password_required", "Masukkan password untuk mengubah laporan yang sudah dikirim.");
  return OK;
}

/** Mengubah isi laporan/foto. Admin: semua. Ketua tim: laporan yang IA BUAT (belum verified) + miliknya sendiri. Petugas: miliknya. */
export function canModifyReport(r: PolicyReport, s: PolicySession): Verdict {
  if (r.deleted_at) return NOT_FOUND;
  if (s.role === "admin") return OK;
  if (s.role === "ketua_tim" && r.created_by === s.officerId && r.officer_id !== s.officerId)
    return r.status === "verified" ? no(403, "locked", "Laporan sudah diverifikasi. Hubungi admin untuk mengubahnya.") : OK;
  if (r.officer_id === s.officerId) return ownerRules(r, s);
  return no(403, "forbidden", s.role === "ketua_tim" ? "Anda hanya dapat mengubah laporan yang Anda buat sendiri." : "Laporan ini milik petugas lain.");
}

/** Menghapus (soft) laporan. Admin: semua. Ketua tim: laporan petugas selain yang verified. Pemilik: aturan pemilik. */
export function canDeleteReport(r: PolicyReport, s: PolicySession): Verdict {
  if (r.deleted_at) return NOT_FOUND;
  if (s.role === "admin") return OK;
  if (s.role === "ketua_tim" && can(s.role, "reports.deleteAny") && r.officer_id !== s.officerId)
    return r.status === "verified" ? no(403, "locked", "Laporan yang sudah diverifikasi hanya dapat dihapus admin.") : OK;
  if (r.officer_id === s.officerId) return ownerRules(r, s);
  return no(403, "forbidden", "Laporan ini milik petugas lain.");
}

export const canViewReport = (r: Pick<PolicyReport, "officer_id">, s: PolicySession) => r.officer_id === s.officerId || can(s.role, "reports.viewAll");
