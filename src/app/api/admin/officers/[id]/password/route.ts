import { db, audit, ensureOk } from "@/lib/supabase/admin";
import { defaultPasswordHash, hashPassword } from "@/lib/auth/password";
import { requireSession } from "@/lib/auth/session";
import { setOfficerPasswordBody } from "@/lib/schemas";
import { fail, HttpError, ok } from "@/lib/http";

/** Admin mengatur/reset password per petugas. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession({ permission: "officers.manage", full: true });
    const { id } = await ctx.params;
    const { password } = setOfficerPasswordBody.parse(await req.json().catch(() => ({})));

    const hash = password ? await hashPassword(password) : await defaultPasswordHash();
    const { data, error } = await db().from("officers")
      .update({ password_hash: hash, must_change_password: true, failed_attempts: 0, locked_until: null })
      .eq("id", id).select("id").maybeSingle();
    ensureOk({ error });
    if (!data) throw new HttpError(404, "Petugas tidak ditemukan.", "not_found");

    await audit(s.officerId, "officer.password_reset", "officer", id, { toDefault: !password });
    return ok({ ok: true, toDefault: !password });
  } catch (e) { return fail(e); }
}
