import { db, ensureOk, getSetting } from "@/lib/supabase/admin";
import { dummyVerify, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, getSession } from "@/lib/auth/session";
import { startSessionBody } from "@/lib/schemas";
import { fail, HttpError, ok } from "@/lib/http";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

/** GET: siapa saya? */
export async function GET() {
  return ok({ session: await getSession() });
}

/**
 * POST: masuk.
 *  - {officerId}              → pilih nama dari daftar (scope draft, tanpa password) atau + password (scope full)
 *  - {identifier, password}   → jalur ketik NIP/Kode/username (admin); selalu wajib password
 */
export async function POST(req: Request) {
  try {
    const { officerId, identifier, password } = startSessionBody.parse(await req.json());
    const base = db().from("officers").select("id,role,password_hash,must_change_password,failed_attempts,locked_until,is_active");
    const { data: o } = ensureOk(await (officerId ? base.eq("id", officerId) : base.eq("identifier", identifier!)).maybeSingle());
    const badLogin = identifier ? "NIP/kode atau password salah." : "Password salah.";

    if (!o || !o.is_active) {
      if (password) await dummyVerify(password);
      throw new HttpError(401, identifier ? badLogin : "Petugas tidak ditemukan atau nonaktif.", "invalid_credentials");
    }
    if (o.locked_until && new Date(o.locked_until) > new Date())
      throw new HttpError(423, "Terlalu banyak percobaan salah. Coba lagi beberapa menit lagi.", "locked");

    if (!password) {
      const needPw = await getSetting<boolean>("auth.require_password_for_create", false);
      if (identifier || o.role !== "petugas" || needPw) throw new HttpError(401, "Password diperlukan.", "password_required");
      await createSession({ officerId: o.id, role: o.role, scope: "draft" });
      return ok({ ok: true, role: o.role, scope: "draft" });
    }

    if (!(await verifyPassword(password, o.password_hash))) {
      const attempts = o.failed_attempts + 1;
      await db().from("officers").update({
        failed_attempts: attempts >= MAX_ATTEMPTS ? 0 : attempts,
        locked_until: attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null,
      }).eq("id", o.id);
      throw new HttpError(401, badLogin, "invalid_credentials");
    }

    await db().from("officers").update({ failed_attempts: 0, locked_until: null }).eq("id", o.id);
    const mustChange = o.must_change_password === true;
    await createSession({ officerId: o.id, role: o.role, scope: "full", ...(mustChange ? { mustChangePassword: true } : {}) });
    return ok({ ok: true, role: o.role, scope: "full", mustChangePassword: mustChange });
  } catch (e) { return fail(e); }
}

export async function DELETE() {
  await destroySession();
  return ok({ ok: true });
}
