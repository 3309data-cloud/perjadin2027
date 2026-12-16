import "server-only";
import { google, type drive_v3 } from "googleapis";
import { Readable } from "node:stream";
import { env } from "@/lib/env";
import { HttpError } from "@/lib/http";

export class DriveError extends HttpError {
  constructor(message: string, code = "drive_error", cause?: unknown) {
    super(502, message, code);
    if (cause) console.error("[drive]", cause);
  }
}

let drive: drive_v3.Drive | null = null;
function getDrive() {
  if (!drive) {
    const auth = new google.auth.OAuth2(env().GOOGLE_CLIENT_ID, env().GOOGLE_CLIENT_SECRET);
    auth.setCredentials({ refresh_token: env().GOOGLE_REFRESH_TOKEN });
    drive = google.drive({ version: "v3", auth });
  }
  return drive;
}

/** Terjemahkan error Google menjadi pesan yang bisa dipahami admin/petugas. */
function wrap(e: unknown, fallback: string): DriveError {
  const msg = String((e as { message?: string })?.message ?? e);
  if (msg.includes("invalid_grant"))
    return new DriveError("Izin Google Drive kedaluwarsa. Hubungi admin untuk menyambungkan ulang.", "drive_auth", e);
  if (msg.includes("storageQuotaExceeded") || msg.includes("quota"))
    return new DriveError("Penyimpanan Google Drive penuh. Hubungi admin.", "drive_quota", e);
  return new DriveError(fallback, "drive_error", e);
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
export const safeName = (s: string) =>
  s.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100) || "tanpa-nama";

async function ensureFolder(parentId: string, name: string): Promise<string> {
  const d = getDrive();
  const q = `'${parentId}' in parents and name='${esc(name)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const found = await d.files.list({ q, fields: "files(id)", pageSize: 1 });
  const id = found.data.files?.[0]?.id;
  if (id) return id;
  const created = await d.files.create({
    requestBody: { name, parents: [parentId], mimeType: "application/vnd.google-apps.folder" },
    fields: "id",
  });
  if (!created.data.id) throw new DriveError("Gagal membuat folder di Google Drive.");
  return created.data.id;
}

/** Struktur: Root / {Tahun} / {Nama Kegiatan} / {YYYY-MM-DD} - {Nama Petugas} */
export async function ensureReportFolder(p: { reportDate: string; activityName: string; officerName: string }) {
  try {
    let parent = env().GOOGLE_DRIVE_ROOT_FOLDER_ID;
    for (const name of [p.reportDate.slice(0, 4), safeName(p.activityName), `${p.reportDate} - ${safeName(p.officerName)}`]) {
      parent = await ensureFolder(parent, name);
    }
    return parent;
  } catch (e) {
    if (e instanceof DriveError) throw e;
    throw wrap(e, "Gagal menyiapkan folder foto di Google Drive.");
  }
}

export async function uploadPhoto(p: { folderId: string; fileName: string; mimeType: string; data: Buffer }) {
  try {
    const res = await getDrive().files.create({
      requestBody: { name: p.fileName, parents: [p.folderId] },
      media: { mimeType: p.mimeType, body: Readable.from(p.data) },
      fields: "id,size",
    });
    if (!res.data.id) throw new Error("Drive tidak mengembalikan id file");
    return res.data.id;
  } catch (e) {
    throw wrap(e, "Gagal mengunggah foto ke Google Drive. Silakan coba lagi.");
  }
}

/** Best-effort: kegagalan hapus tidak boleh menggagalkan operasi utama. */
export async function deleteDriveFile(fileId: string) {
  try { await getDrive().files.delete({ fileId }); }
  catch (e) {
    if ((e as { code?: number })?.code !== 404) console.error("[drive] gagal hapus file", fileId, e);
  }
}

export async function openDriveFile(fileId: string) {
  try {
    const res = await getDrive().files.get({ fileId, alt: "media" }, { responseType: "stream" });
    return res.data as unknown as Readable;
  } catch (e) {
    throw wrap(e, "Foto tidak dapat dimuat dari Google Drive.");
  }
}
