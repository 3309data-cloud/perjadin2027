import { requireSession } from "@/lib/auth/session";
import { findActiveReport } from "@/lib/reports/service";
import { checkDuplicateQuery } from "@/lib/schemas";
import { fail, ok } from "@/lib/http";

/** Dipanggil form saat tanggal dipilih → tampilkan peringatan dini sebelum mengisi. */
export async function GET(req: Request) {
  try {
    await requireSession();
    const url = new URL(req.url);
    const { officerId, date } = checkDuplicateQuery.parse({ officerId: url.searchParams.get("officerId"), date: url.searchParams.get("date") });
    const existing = await findActiveReport(officerId, date);
    return ok({ exists: !!existing, report: existing });
  } catch (e) { return fail(e); }
}
