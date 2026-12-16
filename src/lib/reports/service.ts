import "server-only";
import type { CreateReportBody } from "@/lib/schemas";
import type { Report } from "@/lib/db/types";
import { db, audit, ensureOk } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { HttpError } from "@/lib/http";
import type { Session } from "@/lib/auth/session";
import { can, canDeleteReport, canModifyReport, type Verdict } from "@/lib/auth/permissions";

export const todayInTz = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: env().APP_TIMEZONE }).format(new Date());

export type ReportRow = Pick<Report, "id" | "officer_id" | "created_by" | "activity_id" | "report_date" | "status" | "drive_folder_id" | "deleted_at">;

function enforce(v: Verdict) { if (!v.ok) throw new HttpError(v.status, v.message, v.code); }
/** Aturan siapa boleh mengubah / menghapus laporan = lib/auth/permissions.ts (satu sumber, sudah diuji). */
export const assertCanModify = (report: ReportRow, s: Session) => enforce(canModifyReport(report, s));
export const assertCanDelete = (report: ReportRow, s: Session) => enforce(canDeleteReport(report, s));

export async function findActiveReport(officerId: string, date: string) {
  const { data, error } = await db().from("reports").select("id,status")
    .eq("officer_id", officerId).eq("report_date", date).is("deleted_at", null).maybeSingle();
  ensureOk({ error });
  return data as { id: string; status: string } | null;
}

export async function createDraftReport(input: CreateReportBody, s: Session) {
  if (input.officerId !== s.officerId && !can(s.role, "reports.createForOthers"))
    throw new HttpError(403, "Tidak boleh membuat laporan atas nama petugas lain.", "forbidden");
  const { data: target } = ensureOk(await db().from("officers").select("is_active").eq("id", input.officerId).maybeSingle());
  if (!target) throw new HttpError(404, "Petugas tidak ditemukan.", "not_found");
  if (!target.is_active) throw new HttpError(422, "Petugas ini sudah nonaktif.", "officer_inactive");

  const { data: act } = ensureOk(await db().from("activities_with_status")
    .select("id,name,start_date,end_date,status_override,is_active,participant_mode,quota_enforcement")
    .eq("id", input.activityId).maybeSingle());
  if (!act) throw new HttpError(404, "Kegiatan tidak ditemukan.", "not_found");
  if (!act.is_active) throw new HttpError(422, "Kegiatan ini sudah tidak aktif.", "activity_inactive");

  const today = todayInTz();
  if (input.reportDate > today) throw new HttpError(422, "Tanggal laporan tidak boleh di masa depan.", "date_future");
  if (input.reportDate < act.start_date || (input.reportDate > act.end_date && act.status_override !== "active"))
    throw new HttpError(422, `Tanggal di luar periode kegiatan (${act.start_date} s.d. ${act.end_date}).`, "date_out_of_range");

  // Tujuan harus aktif dan (jika kegiatan membatasi tujuan) termasuk yang diizinkan.
  const { data: purpose } = ensureOk(await db().from("purposes").select("id,is_active").eq("id", input.purposeId).maybeSingle());
  if (!purpose?.is_active) throw new HttpError(422, "Tujuan kegiatan tidak valid.", "purpose_invalid");
  const { count: limited } = ensureOk(await db().from("activity_purposes").select("purpose_id", { count: "exact", head: true }).eq("activity_id", act.id));
  if ((limited ?? 0) > 0) {
    const { data: ok } = ensureOk(await db().from("activity_purposes").select("purpose_id")
      .eq("activity_id", act.id).eq("purpose_id", input.purposeId).maybeSingle());
    if (!ok) throw new HttpError(422, "Tujuan ini tidak tersedia untuk kegiatan tersebut.", "purpose_not_allowed");
  }

  // Peserta & jatah.
  const { data: part } = ensureOk(await db().from("activity_officers").select("quota")
    .eq("activity_id", act.id).eq("officer_id", input.officerId).maybeSingle());
  if (act.participant_mode === "restricted" && !part)
    throw new HttpError(403, "Anda tidak terdaftar sebagai peserta kegiatan ini.", "not_participant");

  const warnings: { code: string; message: string }[] = [];
  if (part && act.quota_enforcement !== "off") {
    const { count } = ensureOk(await db().from("reports").select("id", { count: "exact", head: true })
      .eq("activity_id", act.id).eq("officer_id", input.officerId).is("deleted_at", null));
    if ((count ?? 0) >= part.quota) {
      const message = `Jatah perjalanan Anda untuk kegiatan ini (${part.quota}) sudah terpakai.`;
      if (act.quota_enforcement === "block") throw new HttpError(422, message, "quota_exceeded");
      warnings.push({ code: "quota_exceeded", message });
    }
  }

  const { data, error } = await db().from("reports").insert({
    officer_id: input.officerId, activity_id: input.activityId,
    report_date: input.reportDate, purpose_id: input.purposeId, created_by: s.officerId,
  }).select("id,status").single();

  if (error?.code === "23505") {   // pelanggaran unique index: 1 petugas 1 tanggal
    const existing = await findActiveReport(input.officerId, input.reportDate);
    throw new HttpError(409, "Anda sudah memiliki laporan pada tanggal ini. Buka dan ubah laporan tersebut.",
      "duplicate_report", { existingReportId: existing?.id, existingStatus: existing?.status });
  }
  if (error || !data) throw new HttpError(500, "Gagal membuat laporan.");
  await audit(s.officerId, "report.create", "report", data.id, { date: input.reportDate, activity: input.activityId });
  return { ...data, warnings };
}
