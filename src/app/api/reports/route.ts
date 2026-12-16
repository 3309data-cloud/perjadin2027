import { requireSession } from "@/lib/auth/session";
import { createDraftReport } from "@/lib/reports/service";
import { createReportBody } from "@/lib/schemas";
import { fail, ok } from "@/lib/http";

/** Buat laporan draft baru (menolak: duplikat petugas+tanggal, kegiatan nonaktif, tanggal di luar periode, bukan peserta, jatah habis bila mode block). */
export async function POST(req: Request) {
  try {
    let s = await requireSession();                       // autentikasi SELALU lebih dulu daripada validasi isi permintaan
    const input = createReportBody.parse(await req.json());
    // Atas nama petugas lain → butuh izin (peran diverifikasi ke DB), bukan sekadar percaya cookie.
    if (input.officerId !== s.officerId) s = await requireSession({ permission: "reports.createForOthers", full: true });
    const { warnings, ...report } = await createDraftReport(input, s);
    return ok({ report, warnings }, 201);
  } catch (e) { return fail(e); }
}
