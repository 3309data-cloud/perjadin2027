// Fungsi bertipe untuk setiap endpoint. UI memanggil ini, bukan fetch mentah. Tambahkan di sini saat endpoint baru dibuat.
import { api } from "./api";
import type {
  CreateOfficerBody, ListOfficersResponse, OfficerResponse, UpdateOfficerBody,
  ChangePasswordBody, CheckDuplicateResponse, CreateReportBody, CreateReportResponse, ImportOfficersResponse,
  OfficerOptionsResponse, OkResponse, ResetPasswordResponse, SessionGetResponse, StartSessionBody, StartSessionResponse, UploadPhotoResponse,
} from "@/lib/schemas";

export const sessionApi = {
  get: () => api<SessionGetResponse>("/api/session"),
  start: (body: StartSessionBody) => api<StartSessionResponse>("/api/session", { method: "POST", body }),
  logout: () => api<OkResponse>("/api/session", { method: "DELETE" }),
  changePassword: (body: ChangePasswordBody) => api<OkResponse>("/api/session/password", { method: "POST", body }),
};

export const officersApi = {
  /** Pencarian nama untuk pemilih petugas (min. 2 huruf). */
  search: (q: string, signal?: AbortSignal) => api<OfficerOptionsResponse>(`/api/officers/options?${new URLSearchParams({ q })}`, { signal }),
};

export const reportsApi = {
  create: (body: CreateReportBody) => api<CreateReportResponse>("/api/reports", { method: "POST", body }),
  checkDuplicate: (officerId: string, date: string, signal?: AbortSignal) =>
    api<CheckDuplicateResponse>(`/api/reports/check-duplicate?${new URLSearchParams({ officerId, date })}`, { signal }),
};

export const photosApi = {
  /** Satu foto per request (batas body Vercel ±4,5 MB) → kompres dulu di klien. */
  upload: (reportId: string, stopId: string, file: Blob, signal?: AbortSignal) => {
    const fd = new FormData();
    fd.set("stopId", stopId);
    fd.set("file", file, (file as File).name || "foto.jpg");
    return api<UploadPhotoResponse>(`/api/reports/${reportId}/photos`, { method: "POST", formData: fd, signal, timeoutMs: 60_000 });
  },
  remove: (photoId: string) => api<OkResponse>(`/api/photos/${photoId}`, { method: "DELETE" }),
  /** URL tampilan (proxy; Drive tetap privat). */
  url: (photoId: string) => `/api/photos/${photoId}`,
};

export interface OfficerListParams { q?: string; status?: string; role?: string; active?: string; page?: number; pageSize?: number }

export const adminApi = {
  listOfficers: (p: OfficerListParams, signal?: AbortSignal) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== "" && v !== "all") qs.set(k, String(v));
    return api<ListOfficersResponse>(`/api/admin/officers?${qs}`, { signal });
  },
  createOfficer: (body: CreateOfficerBody) => api<OfficerResponse>("/api/admin/officers", { method: "POST", body }),
  updateOfficer: (id: string, body: UpdateOfficerBody) => api<OfficerResponse>(`/api/admin/officers/${id}`, { method: "PATCH", body }),
  /** dryRun=true: hanya hitung & periksa (untuk pratinjau sebelum benar-benar mengimpor). */
  importOfficers: (rows: Record<string, unknown>[], dryRun = false) =>
    api<ImportOfficersResponse>("/api/admin/officers/import", { method: "POST", body: { rows, dryRun }, timeoutMs: 60_000 }),
  setOfficerPassword: (officerId: string, password?: string) =>
    api<ResetPasswordResponse>(`/api/admin/officers/${officerId}/password`, { method: "POST", body: { password } }),
};
