import "server-only";
import { z } from "zod";

/** Baris kosong di .env ("KUNCI=") dianggap tidak diisi. */
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const schema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SECRET_KEY: z.preprocess(blank, z.string().min(20).optional()),         // sb_secret_... (disarankan)
  SUPABASE_SERVICE_ROLE_KEY: z.preprocess(blank, z.string().min(20).optional()),   // kunci lama (legacy), dipakai bila SECRET_KEY kosong
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET minimal 32 karakter"),
  DEFAULT_OFFICER_PASSWORD: z.string().min(6).default("S3mangat"),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_REFRESH_TOKEN: z.string().min(1),
  GOOGLE_DRIVE_ROOT_FOLDER_ID: z.string().min(1),
  APP_TIMEZONE: z.string().default("Asia/Jakarta"),
})
  .refine((d) => d.SUPABASE_SECRET_KEY || d.SUPABASE_SERVICE_ROLE_KEY, { message: "isi SUPABASE_SECRET_KEY", path: ["SUPABASE_SECRET_KEY"] })
  .transform((d) => ({ ...d, SUPABASE_KEY: (d.SUPABASE_SECRET_KEY ?? d.SUPABASE_SERVICE_ROLE_KEY) as string }));

let cached: z.infer<typeof schema> | null = null;

/** Divalidasi malas (saat pertama dipakai) supaya `next build` tidak gagal tanpa env. */
export function env() {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Konfigurasi environment belum lengkap/valid: ${missing}`);
    }
    cached = parsed.data;
  }
  return cached;
}
