import "server-only";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { HttpError } from "@/lib/http";
import { db, ensureOk } from "@/lib/supabase/admin";
import { can, type Permission, type Role } from "./permissions";
import { SESSION_COOKIE, sessionHours, signSession, verifySession } from "./token";
import type { SessionInfo, SessionScope } from "@/lib/schemas/dto";

/** draft = sekadar memilih nama (hanya boleh mengubah laporan berstatus draft).
 *  full  = sudah memasukkan password (boleh mengubah/menghapus laporan miliknya). */
export type { SessionScope };
export type Session = SessionInfo;

export async function createSession(s: Session) {
  const hours = sessionHours(s.scope);
  (await cookies()).set(SESSION_COOKIE, await signSession(s, env().SESSION_SECRET), {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: hours * 3600,
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifySession(token, env().SESSION_SECRET) : null;
}

export async function destroySession() { (await cookies()).delete(SESSION_COOKIE); }

/**
 * Pintu masuk semua route berlogin.
 *  - `permission`: aksi terbatas peran (matriks di permissions.ts). Peran DIAMBIL DARI DB (cookie bisa usang: admin baru diturunkan, akun dinonaktifkan).
 *  - `verifyRole`: untuk route yang memakai kebijakan laporan; peran staf diverifikasi ke DB, petugas tak perlu (tanpa hak istimewa).
 * Mengembalikan sesi dengan `role` terbaru dari DB bila diverifikasi.
 */
export async function requireSession(opts: { full?: boolean; permission?: Permission; verifyRole?: boolean; allowMustChange?: boolean } = {}): Promise<Session> {
  let s = await getSession();
  if (!s) throw new HttpError(401, "Silakan pilih nama petugas terlebih dahulu.", "unauthenticated");
  if (s.mustChangePassword && !opts.allowMustChange)
    throw new HttpError(403, "Anda harus mengganti password terlebih dahulu.", "password_change_required");
  if (opts.full && s.scope !== "full") throw new HttpError(403, "Masukkan password untuk melanjutkan.", "password_required");

  if (opts.permission || (opts.verifyRole && s.role !== "petugas")) {
    const { data } = ensureOk(await db().from("officers").select("role,is_active").eq("id", s.officerId).maybeSingle());
    if (!data || !data.is_active) throw new HttpError(403, "Akun Anda sudah tidak aktif.", "forbidden");
    s = { ...s, role: data.role as Role };
    if (opts.permission && !can(s.role, opts.permission)) throw new HttpError(403, "Anda tidak memiliki izin untuk melakukan ini.", "forbidden");
  }
  return s;
}
