import { z } from "zod";
import { uuid } from "./common";

/** officerId = memilih dari daftar petugas; identifier = mengetik NIP/Kode/username (jalur admin, tidak ada di daftar publik). */
export const startSessionBody = z
  .object({
    officerId: uuid.optional(),
    identifier: z.string().trim().min(1).max(50).optional(),
    password: z.string().min(1).max(200).optional(),
  })
  .refine((d) => !!d.officerId !== !!d.identifier, { message: "Sertakan officerId atau identifier (salah satu)." });

export const changePasswordBody = z.object({
  oldPassword: z.string().min(1),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter").max(100),
});
export type StartSessionBody = z.infer<typeof startSessionBody>;
export type ChangePasswordBody = z.infer<typeof changePasswordBody>;
