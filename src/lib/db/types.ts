// Tipe baris tabel (snake_case persis seperti DB). Perbarui bersama setiap migrasi (D-16).
// Sumber: supabase/migrations/0001_init.sql + 0002_master_data_quota.sql
export type UserRole = "admin" | "ketua_tim" | "petugas";
export type ReportStatus = "draft" | "submitted" | "needs_revision" | "verified";
export type Json = string | number | boolean | null | { [k: string]: Json } | Json[];
type Ts = string;   // timestamptz ISO
type D = string;    // date YYYY-MM-DD

export interface Officer {
  id: string; identifier: string; full_name: string; status: string | null; rank_group: string | null;
  role: UserRole; password_hash: string; must_change_password: boolean; failed_attempts: number;
  locked_until: Ts | null; is_active: boolean; auth_user_id: string | null; created_at: Ts; updated_at: Ts;
}
/** Jangan pernah mengirim `password_hash`, `failed_attempts`, `locked_until` ke klien. */
export type PublicOfficer = Pick<Officer, "id" | "identifier" | "full_name" | "status" | "rank_group" | "role" | "is_active">;

export interface Activity {
  id: string; name: string; description: string | null; start_date: D; end_date: D; grace_days: number;
  status_override: "active" | "inactive" | null; budget_code: string | null; budget_code_audited: string | null;
  participant_mode: "open" | "restricted"; quota_enforcement: "off" | "warn" | "block"; created_by: string | null; created_at: Ts; updated_at: Ts;
}
export interface ActivityWithStatus extends Activity { report_deadline: D; is_active: boolean }
export interface ActivityOfficer { activity_id: string; officer_id: string; quota: number; note: string | null; created_at: Ts; updated_at: Ts }
export interface ActivityPurpose { activity_id: string; purpose_id: string }
export interface Purpose { id: string; name: string; is_active: boolean; sort_order: number; created_at: Ts }
export interface District { id: string; code: string | null; name: string; is_active: boolean; created_at: Ts }
export interface Village { id: string; district_id: string; code: string | null; name: string; is_active: boolean; created_at: Ts }

export interface Report {
  id: string; officer_id: string; activity_id: string; report_date: D; purpose_id: string | null; status: ReportStatus;
  revision_note: string | null; submitted_at: Ts | null; verified_at: Ts | null; verified_by: string | null;
  drive_folder_id: string | null; data: Json; created_by: string | null; deleted_at: Ts | null; deleted_by: string | null; created_at: Ts; updated_at: Ts;
}
export interface ReportStop {
  id: string; report_id: string; position: number; district_id: string | null; village_id: string | null;
  summary: string | null; visited_people: string | null; created_at: Ts;
}
export interface ReportPhoto {
  id: string; report_id: string; stop_id: string; drive_file_id: string; file_name: string; mime_type: string;
  size_bytes: number; position: number; caption: string | null; created_at: Ts;
}

export interface AppSetting { key: string; value: Json; description: string | null; updated_at: Ts; updated_by: string | null }
export interface Signatory { id: string; role_key: string; full_name: string; nip: string | null; position: string | null; is_default: boolean; valid_from: D | null; valid_to: D | null; created_at: Ts }
export interface DocumentTemplate { code: string; name: string; description: string | null; is_enabled: boolean; config: Json; sort_order: number }
export interface GeneratedDocument { id: string; report_id: string | null; template_code: string; format: "pdf" | "docx"; generated_by: string | null; created_at: Ts }
export interface AuditLogRow { id: number; actor_id: string | null; action: string; entity: string; entity_id: string | null; details: Json | null; created_at: Ts }

export interface ActivityQuotaProgress {
  activity_id: string; officer_id: string; identifier: string; full_name: string; quota: number;
  submitted_count: number; draft_count: number; total_count: number; remaining: number;
}
