// Klien API untuk browser. Tanpa dependensi; semua galat menjadi ApiError berpesan Indonesia (siap ditampilkan).
// Catatan: hanya sintaks TypeScript yang dapat dihapus (tanpa parameter properties/enum) agar bisa diuji langsung di Node.

export interface ApiIssue { path: string; message: string }
export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;            // dikirim sebagai JSON
  formData?: FormData;       // unggah berkas (jangan set Content-Type manual)
  signal?: AbortSignal;
  timeoutMs?: number;        // default 30 dtk
  retries?: number;          // default: 2 untuk GET, 0 untuk lainnya (hanya galat jaringan/timeout/502-504)
}

export class ApiError extends Error {
  status: number;
  code: string;
  extra: Record<string, unknown>;
  issues?: ApiIssue[];
  constructor(status: number, code: string, message: string, extra: Record<string, unknown> = {}, issues?: ApiIssue[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.extra = extra;
    this.issues = issues;
  }
  /** Galat yang masuk akal dicoba ulang (koneksi/timeout/server sibuk). */
  get retryable() { return this.code === "network" || this.code === "timeout" || [502, 503, 504].includes(this.status); }
}

let onUnauthenticated: (() => void) | null = null;
/** Didaftarkan sekali oleh aplikasi (WP-2.3) untuk mengarahkan ke halaman pilih nama saat sesi habis. */
export function setUnauthenticatedHandler(fn: (() => void) | null) { onUnauthenticated = fn; }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function fromStatus(status: number): ApiError {
  if (status === 413) return new ApiError(status, "too_large", "Berkas terlalu besar untuk diunggah.");
  if (status === 429) return new ApiError(status, "rate_limited", "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.");
  if (status >= 500) return new ApiError(status, "server", "Server sedang bermasalah. Coba lagi sebentar.");
  return new ApiError(status, "error", "Permintaan gagal. Coba lagi.");
}

async function attempt<T>(path: string, o: ApiRequestOptions): Promise<T> {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, o.timeoutMs ?? 30_000);
  const onAbort = () => ctrl.abort();
  o.signal?.addEventListener("abort", onAbort);

  try {
    const init: RequestInit = { method: o.method ?? "GET", signal: ctrl.signal, credentials: "same-origin" };
    if (o.formData) init.body = o.formData;
    else if (o.body !== undefined) { init.body = JSON.stringify(o.body); init.headers = { "Content-Type": "application/json" }; }

    let res: Response;
    try { res = await fetch(path, init); }
    catch {
      if (timedOut) throw new ApiError(0, "timeout", "Permintaan terlalu lama. Coba lagi.");
      if (o.signal?.aborted) throw new ApiError(0, "aborted", "Dibatalkan.");
      throw new ApiError(0, "network", "Tidak ada koneksi internet. Periksa sinyal Anda lalu coba lagi.");
    }

    const text = await res.text().catch(() => "");
    let json: unknown = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* bukan JSON (mis. halaman galat Vercel) */ }

    if (!res.ok) {
      const e = (json as { error?: { code?: string; message?: string; issues?: ApiIssue[] } } | null)?.error;
      if (e?.code && e.message) {
        const { code, message, issues, ...extra } = e;
        const err = new ApiError(res.status, code, message, extra, issues);
        if (res.status === 401 && code === "unauthenticated") onUnauthenticated?.();
        throw err;
      }
      throw fromStatus(res.status);
    }
    if (text && json === null) throw new ApiError(res.status, "bad_response", "Respons server tidak dikenali. Muat ulang halaman.");
    return json as T;
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", onAbort);
  }
}

export async function api<T>(path: string, o: ApiRequestOptions = {}): Promise<T> {
  const retries = o.retries ?? ((o.method ?? "GET") === "GET" ? 2 : 0);
  for (let i = 0; ; i++) {
    try { return await attempt<T>(path, o); }
    catch (e) {
      if (!(e instanceof ApiError) || !e.retryable || i >= retries) throw e;
      await sleep(400 * 2 ** i);
    }
  }
}

/** Pesan yang aman ditampilkan ke pengguna untuk galat apa pun. */
export function errorMessage(e: unknown, fallback = "Terjadi kesalahan. Coba lagi."): string {
  if (e instanceof ApiError) return e.message;
  return fallback;
}
