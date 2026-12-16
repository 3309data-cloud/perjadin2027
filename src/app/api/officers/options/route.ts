import { db, ensureOk } from "@/lib/supabase/admin";
import { sanitizeSearch } from "@/lib/officers/search";
import { fail, ok } from "@/lib/http";

/**
 * Pencarian nama untuk pemilih petugas di halaman masuk (publik, tanpa sesi).
 * Sengaja terbatas: minimal 2 huruf, maks 20 hasil, tanpa admin/nonaktif, NIP hanya 4 digit terakhir.
 * (Pembatasan laju menyusul di WP-8.1.)
 */
export async function GET(req: Request) {
  try {
    const raw = new URL(req.url).searchParams.get("q") ?? "";
    const q = sanitizeSearch(raw);
    if (q.length < 2) return ok({ officers: [] });

    const { data } = ensureOk(await db().from("officers")
      .select("id,full_name,status,rank_group,identifier")
      .eq("is_active", true).eq("role", "petugas")
      .or(`full_name.ilike.*${q}*,identifier.ilike.${q}*`)
      .order("full_name").limit(20));

    return ok({
      officers: (data ?? []).map((o) => ({
        id: o.id, fullName: o.full_name, status: o.status, rankGroup: o.rank_group, idHint: String(o.identifier).slice(-4),
      })),
    });
  } catch (e) { return fail(e); }
}
