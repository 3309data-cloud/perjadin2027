import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db, ensureOk } from "@/lib/supabase/admin";
import { getSession } from "./session";
import { homeFor, type Role } from "./permissions";

/** Sesi + data petugas (nama, peran) untuk halaman server. null bila belum masuk / akun dinonaktifkan. Di-cache per request. */
export const getCurrentOfficer = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const { data } = ensureOk(await db().from("officers").select("id,full_name,identifier,role,is_active").eq("id", session.officerId).maybeSingle());
  if (!data || !data.is_active) return null;
  return { session, officer: { id: data.id as string, fullName: data.full_name as string, identifier: data.identifier as string, role: data.role as Role } };
});

/** Penjaga halaman server: hanya peran tertentu (mis. halaman khusus admin). Peran lain dikembalikan ke beranda masing-masing. */
export async function requirePageRole(roles: Role[]) {
  const cur = await getCurrentOfficer();
  if (!cur) redirect("/?reason=expired");
  if (!roles.includes(cur.officer.role)) redirect(homeFor(cur.officer.role));
  return cur;
}
