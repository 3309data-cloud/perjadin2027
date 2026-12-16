import { db, audit, ensureOk } from "@/lib/supabase/admin";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, requireSession } from "@/lib/auth/session";
import { changePasswordBody } from "@/lib/schemas";
import { env } from "@/lib/env";
import { fail, HttpError, ok } from "@/lib/http";

/** Ganti password sendiri. Boleh dipanggil sesi yang 'wajib ganti password'; setelah berhasil sesi diterbitkan ulang tanpa kewajiban itu. */
export async function POST(req: Request) {
  try {
    const s = await requireSession({ full: true, allowMustChange: true });
    const { oldPassword, newPassword } = changePasswordBody.parse(await req.json());
    if (newPassword === env().DEFAULT_OFFICER_PASSWORD)
      throw new HttpError(422, "Password baru tidak boleh sama dengan password awal.", "weak_password");
    if (newPassword === oldPassword)
      throw new HttpError(422, "Password baru harus berbeda dari password lama.", "weak_password");

    const { data: o } = ensureOk(await db().from("officers").select("password_hash").eq("id", s.officerId).maybeSingle());
    if (!o || !(await verifyPassword(oldPassword, o.password_hash)))
      throw new HttpError(401, "Password lama salah.", "invalid_credentials");

    ensureOk(await db().from("officers").update({ password_hash: await hashPassword(newPassword), must_change_password: false }).eq("id", s.officerId));
    await createSession({ officerId: s.officerId, role: s.role, scope: "full" });
    await audit(s.officerId, "officer.password_change", "officer", s.officerId);
    return ok({ ok: true });
  } catch (e) { return fail(e); }
}
