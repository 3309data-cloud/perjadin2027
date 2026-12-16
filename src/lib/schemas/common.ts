import { z } from "zod";
export const uuid = z.string().uuid();
export const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD").refine((v) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;   // tolak 2026-02-30, 2026-13-99
}, "Tanggal tidak valid");
export const reportStatus = z.enum(["draft", "submitted", "needs_revision", "verified"]);
export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
