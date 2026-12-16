import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { HttpError } from "@/lib/http";

let client: SupabaseClient | null = null;

/** Klien service-role: HANYA di server. Melewati RLS, jadi otorisasi dicek di kode route. */
export function db(): SupabaseClient {
  if (!client) {
    client = createClient(env().SUPABASE_URL, env().SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/** Gangguan database ≠ "data tidak ada": lempar 503 agar UI menampilkan pesan yang benar (dan GET bisa dicoba ulang). */
export function ensureOk<R extends { error: { message: string } | null }>(res: R): R {
  if (res.error) {
    console.error("[db]", res.error.message);
    throw new HttpError(503, "Data tidak dapat dimuat saat ini. Coba lagi sebentar.", "db_unavailable");
  }
  return res;
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const { data } = ensureOk(await db().from("app_settings").select("value").eq("key", key).maybeSingle());
  return (data?.value as T | undefined) ?? fallback;
}

export async function audit(actorId: string | null, action: string, entity: string, entityId?: string, details?: unknown) {
  const { error } = await db().from("audit_log").insert({ actor_id: actorId, action, entity, entity_id: entityId, details });
  if (error) console.error("[audit] gagal mencatat:", error.message);
}
