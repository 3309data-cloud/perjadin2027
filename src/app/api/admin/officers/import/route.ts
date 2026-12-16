import { db, audit, ensureOk } from "@/lib/supabase/admin";
import { defaultPasswordHash } from "@/lib/auth/password";
import { requireSession } from "@/lib/auth/session";
import { parseOfficerRows } from "@/lib/officers/import";
import { importOfficersBody } from "@/lib/schemas";
import { fail, HttpError, ok } from "@/lib/http";

export const maxDuration = 60;

interface Existing { id: string; identifier: string; full_name: string; status: string | null; rank_group: string | null }

/**
 * Impor petugas dari baris CSV/XLSX (dibaca di browser). `dryRun: true` hanya menghitung & memeriksa.
 * Baru → password awal (wajib diganti); sudah ada → hanya profil yang berubah diperbarui (password/peran/aktif tak disentuh).
 */
export async function POST(req: Request) {
  try {
    const s = await requireSession({ permission: "officers.manage", full: true });
    const { rows, dryRun } = importOfficersBody.parse(await req.json());
    const { valid, errors } = parseOfficerRows(rows);
    if (!valid.length) throw new HttpError(422, "Tidak ada baris valid untuk diimpor.", "empty_import", { errors });

    // .in() dipecah per 100: ribuan NIP dalam satu URL melewati batas panjang gateway.
    const chunks: string[][] = [];
    for (let i = 0; i < valid.length; i += 100) chunks.push(valid.slice(i, i + 100).map((v) => v.identifier));
    const found = await Promise.all(chunks.map(async (ids) =>
      ensureOk(await db().from("officers").select("id,identifier,full_name,status,rank_group").in("identifier", ids)).data as Existing[] | null));
    const existing = new Map<string, Existing>(found.flatMap((d) => d ?? []).map((e) => [e.identifier, e]));

    const toInsert = valid.filter((v) => !existing.has(v.identifier));
    const toUpdate = valid.filter((v) => {
      const e = existing.get(v.identifier);
      return !!e && (e.full_name !== v.full_name || (e.status ?? null) !== v.status || (e.rank_group ?? null) !== v.rank_group);
    });
    const unchanged = valid.length - toInsert.length - toUpdate.length;
    const summary = { inserted: toInsert.length, updated: toUpdate.length, unchanged, errors, dryRun: !!dryRun };
    if (dryRun) return ok(summary);

    if (toInsert.length) {
      const hash = await defaultPasswordHash();   // satu hash untuk semua: password awal identik, tiap orang wajib menggantinya
      for (let i = 0; i < toInsert.length; i += 500) {
        const { error } = await db().from("officers").insert(
          toInsert.slice(i, i + 500).map((v) => ({ ...v, role: "petugas", password_hash: hash, must_change_password: true })));
        if (error) throw new HttpError(500, `Gagal menyimpan petugas baru: ${error.message}`);
      }
    }
    for (let i = 0; i < toUpdate.length; i += 20) {
      const results = await Promise.all(toUpdate.slice(i, i + 20).map((v) =>
        db().from("officers").update({ full_name: v.full_name, status: v.status, rank_group: v.rank_group }).eq("id", existing.get(v.identifier)!.id)));
      const bad = results.find((r) => r.error);
      if (bad?.error) throw new HttpError(500, `Gagal memperbarui petugas: ${bad.error.message}`);
    }

    await audit(s.officerId, "officer.import", "officer", undefined, { inserted: toInsert.length, updated: toUpdate.length, unchanged, errors: errors.length });
    return ok(summary);
  } catch (e) { return fail(e); }
}
