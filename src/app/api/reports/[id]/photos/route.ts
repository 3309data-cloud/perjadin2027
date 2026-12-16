import { db, getSetting, audit, ensureOk } from "@/lib/supabase/admin";
import { requireSession } from "@/lib/auth/session";
import { assertCanModify, type ReportRow } from "@/lib/reports/service";
import { deleteDriveFile, ensureReportFolder, safeName, uploadPhoto } from "@/lib/drive";
import { fail, HttpError, ok } from "@/lib/http";

export const maxDuration = 30;

// Batas body fungsi Vercel ±4,5 MB → klien WAJIB mengompres (±1600px) dan mengunggah 1 foto per request.
const MAX_BYTES = 4 * 1024 * 1024;

function sniffMime(b: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession({ verifyRole: true });
    const { id: reportId } = await ctx.params;

    const { data: report } = ensureOk(await db().from("reports")
      .select("id,officer_id,created_by,activity_id,report_date,status,drive_folder_id,deleted_at,officers!reports_officer_id_fkey(full_name),activities(name)")
      .eq("id", reportId).maybeSingle());
    if (!report) throw new HttpError(404, "Laporan tidak ditemukan.", "not_found");
    assertCanModify(report as unknown as ReportRow, s);

    const form = await req.formData();
    const file = form.get("file");
    const stopId = String(form.get("stopId") ?? "");
    if (!(file instanceof File)) throw new HttpError(422, "Berkas foto tidak ditemukan.", "validation");
    if (file.size === 0) throw new HttpError(422, "Berkas foto kosong.", "validation");
    if (file.size > MAX_BYTES) throw new HttpError(413, "Ukuran foto terlalu besar (maks 4 MB). Foto akan dikompres otomatis oleh aplikasi.", "too_large");

    const data = Buffer.from(await file.arrayBuffer());
    const mime = sniffMime(data);
    if (!mime) throw new HttpError(415, "Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.", "unsupported_type");

    const { data: stop } = ensureOk(await db().from("report_stops").select("id").eq("id", stopId).eq("report_id", reportId).maybeSingle());
    if (!stop) throw new HttpError(422, "Lokasi kunjungan tidak valid untuk laporan ini.", "validation");

    const max = await getSetting<number>("report.max_photos_per_stop", 6);
    const { count } = ensureOk(await db().from("report_photos").select("id", { count: "exact", head: true }).eq("stop_id", stopId));
    if ((count ?? 0) >= max) throw new HttpError(422, `Maksimal ${max} foto per lokasi.`, "photo_limit");

    const r = report as unknown as { drive_folder_id: string | null; report_date: string;
      officers: { full_name: string }; activities: { name: string } };
    let folderId = r.drive_folder_id;
    if (!folderId) {
      folderId = await ensureReportFolder({ reportDate: r.report_date, activityName: r.activities.name, officerName: r.officers.full_name });
      await db().from("reports").update({ drive_folder_id: folderId }).eq("id", reportId);
    }

    const position = (count ?? 0) + 1;
    const fileName = `${safeName(r.officers.full_name)}_${r.report_date}_${Date.now()}.${EXT[mime]}`;
    const driveFileId = await uploadPhoto({ folderId, fileName, mimeType: mime, data });

    const { data: photo, error } = await db().from("report_photos").insert({
      report_id: reportId, stop_id: stopId, drive_file_id: driveFileId,
      file_name: fileName, mime_type: mime, size_bytes: data.length, position,
    }).select("id,stop_id,position,file_name").single();
    if (error || !photo) {
      await deleteDriveFile(driveFileId); // rollback agar tidak ada file yatim di Drive
      throw new HttpError(500, "Foto terunggah tetapi gagal dicatat. Silakan ulangi.");
    }
    await audit(s.officerId, "photo.upload", "report", reportId, { photoId: photo.id });
    return ok({ photo }, 201);
  } catch (e) { return fail(e); }
}
