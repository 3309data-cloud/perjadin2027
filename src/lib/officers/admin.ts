import "server-only";
import type { AdminOfficerDto } from "@/lib/schemas";

export const OFFICER_COLS = "id,identifier,full_name,status,rank_group,role,is_active,must_change_password,locked_until";

/** Baris DB → DTO untuk admin. `password_hash` & hitungan percobaan TIDAK pernah ikut. */
export function toAdminDto(r: Record<string, unknown>): AdminOfficerDto {
  return {
    id: r.id as string, identifier: r.identifier as string, fullName: r.full_name as string,
    status: (r.status as string | null) ?? null, rankGroup: (r.rank_group as string | null) ?? null,
    role: r.role as AdminOfficerDto["role"], isActive: r.is_active as boolean, mustChangePassword: r.must_change_password as boolean,
    locked: !!r.locked_until && new Date(r.locked_until as string) > new Date(),
  };
}
