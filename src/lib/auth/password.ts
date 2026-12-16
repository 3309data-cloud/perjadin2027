import "server-only";
import bcrypt from "bcryptjs";
import { env } from "@/lib/env";

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
export const defaultPasswordHash = () => hashPassword(env().DEFAULT_OFFICER_PASSWORD);

let dummy: Promise<string> | null = null;
/** Dipanggil saat akun tidak ada, supaya waktu respons sama dengan akun yang ada (cegah penebakan NIP lewat timing). */
export async function dummyVerify(plain: string) {
  dummy ??= hashPassword(`dummy-${Math.random()}`);
  await verifyPassword(plain, await dummy);
}
