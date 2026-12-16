// Bentuk respons API (camelCase, D-21). Dipakai klien untuk mengetik hasil `api<T>()`.
import type { ReportStatus, UserRole } from "@/lib/db/types";

export type SessionScope = "draft" | "full";
export interface SessionInfo { officerId: string; role: UserRole; scope: SessionScope; mustChangePassword?: boolean }
export interface Warning { code: string; message: string }
export interface ReportSummaryDto { id: string; status: ReportStatus }

export interface SessionGetResponse { session: SessionInfo | null }
export interface StartSessionResponse { ok: true; role: UserRole; scope: SessionScope; mustChangePassword?: boolean }
export interface OfficerOption { id: string; fullName: string; status: string | null; rankGroup: string | null; idHint: string }
export interface OfficerOptionsResponse { officers: OfficerOption[] }
export interface OkResponse { ok: true }
export interface ResetPasswordResponse { ok: true; toDefault: boolean }
export interface CreateReportResponse { report: ReportSummaryDto; warnings: Warning[] }
export interface CheckDuplicateResponse { exists: boolean; report: ReportSummaryDto | null }
export interface PhotoDto { id: string; stopId: string; position: number; fileName: string }
export interface UploadPhotoResponse { photo: PhotoDto }
export interface AdminOfficerDto {
  id: string; identifier: string; fullName: string; status: string | null; rankGroup: string | null;
  role: UserRole; isActive: boolean; mustChangePassword: boolean; locked: boolean;
}
export interface ListOfficersResponse { items: AdminOfficerDto[]; total: number; page: number; pageSize: number; statusOptions: string[] }
export interface OfficerResponse { officer: AdminOfficerDto }
export interface ImportOfficersResponse { inserted: number; updated: number; unchanged: number; errors: { row: number; message: string }[]; dryRun: boolean }
