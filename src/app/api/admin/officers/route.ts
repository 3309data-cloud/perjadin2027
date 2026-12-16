import { db, audit, ensureOk } from "@/lib/supabase/admin";
import { defaultPasswordHash } from "@/lib/auth/password";
import { requireSession } from "@/lib/auth/session";
import { OFFICER_COLS, toAdminDto } from "@/lib/officers/admin";
import { sanitizeSearch } from "@/lib/officers/search";
import { createOfficerBody, listOfficersQuery } from "@/lib/schemas";
import { fail, HttpError, ok } from "@/lib/http";

/** Daftar petugas (server-side: cari, filter, paginasi). */
export async function GET(req: Request) {
  try {
    await requireSession({ permission: "officers.manage", full: true });
    const raw = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
    const p = listOfficersQuery.parse(raw);

    let qb = db().from("officers").select(OFFICER_COLS, { count: "exact" });
    const s = p.q ? sanitizeSearch(p.q) : "";
    if (s) qb = qb.or(`full_name.ilike.*${s}*,identifier.ilike.*${s}*`);
    if (p.status) qb = qb.eq("status", p.status);
    if (p.role) qb = qb.eq("role", p.role);
    if (p.active !== "all") qb = qb.eq("is_active", p.active === "true");
    const from = (p.page - 1) * p.pageSize;
    const { data, count } = ensureOk(await qb.order("full_name").range(from, from + p.pageSize - 1));

    const st = ensureOk(await db().from("officers").select("status").not("status", "is", null).limit(5000));
    const statusOptions = [...new Set((st.data ?? []).map((r) => r.status as string))].sort((a, b) => a.localeCompare(b));

    return ok({ items: (data ?? []).map(toAdminDto), total: count ?? 0, page: p.page, pageSize: p.pageSize, statusOptions });
  } catch (e) { return fail(e); }
}

/** Tambah satu petugas (password awal; wajib diganti saat masuk). */
export async function POST(req: Request) {
  try {
    const s = await requireSession({ permission: "officers.manage", full: true });
    const b = createOfficerBody.parse(await req.json());
    const { data, error } = await db().from("officers").insert({
      identifier: b.identifier, full_name: b.fullName, status: b.status ?? null, rank_group: b.rankGroup ?? null,
      role: "petugas", password_hash: await defaultPasswordHash(), must_change_password: true,
    }).select(OFFICER_COLS).single();
    if (error?.code === "23505") throw new HttpError(409, `NIP/Kode ${b.identifier} sudah terdaftar.`, "duplicate_identifier");
    ensureOk({ error });
    await audit(s.officerId, "officer.create", "officer", data!.id as string, { identifier: b.identifier });
    return ok({ officer: toAdminDto(data!) }, 201);
  } catch (e) { return fail(e); }
}
