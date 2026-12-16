import { z } from "zod";
import { pagination } from "./common";

const optText = (max: number) => z.string().trim().max(max).transform((v) => (v === "" ? null : v)).nullable().optional();

export const importOfficersBody = z.object({
  rows: z.array(z.record(z.unknown())).min(1).max(3000),
  dryRun: z.boolean().optional(),          // true = hitung & periksa saja, tanpa menulis
});
export const setOfficerPasswordBody = z.object({ password: z.string().min(8).max(100).optional() }); // kosong = reset ke password awal

export const listOfficersQuery = pagination.extend({
  q: z.string().trim().max(50).optional(),
  status: z.string().trim().max(60).optional(),
  role: z.enum(["admin", "ketua_tim", "petugas"]).optional(),
  active: z.enum(["all", "true", "false"]).default("all"),
});
export const createOfficerBody = z.object({
  identifier: z.string().trim().min(1, "NIP/Kode wajib diisi").max(50),
  fullName: z.string().trim().min(1, "Nama wajib diisi").max(120),
  status: optText(60), rankGroup: optText(60),
});
export const updateOfficerBody = z.object({
  fullName: z.string().trim().min(1, "Nama wajib diisi").max(120).optional(),
  status: optText(60), rankGroup: optText(60),
  role: z.enum(["admin", "ketua_tim", "petugas"]).optional(),
  isActive: z.boolean().optional(),
}).refine((d) => Object.keys(d).length > 0, { message: "Tidak ada perubahan." });

export type CreateOfficerBody = z.infer<typeof createOfficerBody>;
export type UpdateOfficerBody = z.infer<typeof updateOfficerBody>;
export type ListOfficersQuery = z.infer<typeof listOfficersQuery>;
