import { z } from "zod";
import { db, audit, ensureOk } from "@/lib/supabase/admin";
import { requireSession } from "@/lib/auth/session";
import { OFFICER_COLS, toAdminDto } from "@/lib/officers/admin";
import { updateOfficerBody } from "@/lib/schemas";
import { fail, HttpError, ok } from "@/lib/http";

/** Ubah profil, peran, atau status aktif. Menolak: mengunci diri sendiri & menghapus admin aktif terakhir. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession({ permission: "officers.manage", full: true });
    const id = z.string().uuid().safeParse((await ctx.params).id);
    if (!id.success) throw new HttpError(404, "Petugas tidak ditemukan.", "not_found");
    const patch = updateOfficerBody.parse(await req.json());

    const { data: cur } = ensureOk(await db().from("officers").select(OFFICER_COLS).eq("id", id.data).maybeSingle());
    if (!cur) throw new HttpError(404, "Petugas tidak ditemukan.", "not_found");

    const demotes = patch.role !== undefined && patch.role !== "admin";
    const deactivates = patch.isActive === false;
    if (id.data === s.officerId && (demotes || deactivates))
      throw new HttpError(422, "Anda tidak dapat menonaktifkan atau menurunkan peran akun Anda sendiri.", "self_modification");
    if (cur.role === "admin" && cur.is_active && (demotes || deactivates)) {
      const { data: others } = ensureOk(await db().from("officers").select("id").eq("role", "admin").eq("is_active", true).neq("id", id.data).limit(1));
      if (!others?.length) throw new HttpError(422, "Harus ada minimal satu admin aktif.", "last_admin");
    }

    const upd: Record<string, unknown> = {};
    if (patch.fullName !== undefined) upd.full_name = patch.fullName;
    if (patch.status !== undefined) upd.status = patch.status;
    if (patch.rankGroup !== undefined) upd.rank_group = patch.rankGroup;
    if (patch.role !== undefined) upd.role = patch.role;
    if (patch.isActive !== undefined) upd.is_active = patch.isActive;

    const { data, error } = await db().from("officers").update(upd).eq("id", id.data).select(OFFICER_COLS).maybeSingle();
    ensureOk({ error });
    if (!data) throw new HttpError(404, "Petugas tidak ditemukan.", "not_found");
    await audit(s.officerId, "officer.update", "officer", id.data, { fields: Object.keys(upd) });
    return ok({ officer: toAdminDto(data) });
  } catch (e) { return fail(e); }
}
