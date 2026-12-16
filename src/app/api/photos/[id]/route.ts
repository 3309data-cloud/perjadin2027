import { Readable } from "node:stream";
import { db, audit, ensureOk } from "@/lib/supabase/admin";
import { requireSession } from "@/lib/auth/session";
import { assertCanModify, type ReportRow } from "@/lib/reports/service";
import { deleteDriveFile, openDriveFile } from "@/lib/drive";
import { canViewReport } from "@/lib/auth/permissions";
import { fail, HttpError, ok } from "@/lib/http";

async function load(id: string) {
  const { data } = ensureOk(await db().from("report_photos")
    .select("id,drive_file_id,mime_type,report_id,reports(id,officer_id,created_by,status,drive_folder_id,deleted_at,activity_id,report_date)")
    .eq("id", id).maybeSingle());
  if (!data) throw new HttpError(404, "Foto tidak ditemukan.", "not_found");
  return data as unknown as { id: string; drive_file_id: string; mime_type: string; report_id: string; reports: ReportRow };
}

/** Proxy foto: Drive tetap privat; akses dikontrol aplikasi. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession({ verifyRole: true });
    const photo = await load((await ctx.params).id);
    if (!canViewReport(photo.reports, s))
      throw new HttpError(403, "Tidak berhak melihat foto ini.", "forbidden");
    const stream = await openDriveFile(photo.drive_file_id);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: { "Content-Type": photo.mime_type, "Cache-Control": "private, max-age=86400" },
    });
  } catch (e) { return fail(e); }
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession({ verifyRole: true });
    const photo = await load((await ctx.params).id);
    assertCanModify(photo.reports, s);
    const { error } = await db().from("report_photos").delete().eq("id", photo.id);
    if (error) throw new HttpError(500, "Gagal menghapus foto.");
    await deleteDriveFile(photo.drive_file_id);
    await audit(s.officerId, "photo.delete", "report", photo.report_id, { photoId: photo.id });
    return ok({ ok: true });
  } catch (e) { return fail(e); }
}
