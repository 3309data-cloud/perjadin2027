/** Cegah open-redirect: hanya jalur internal ("/..." bukan "//..." atau "/\\..."). */
export function safeNextPath(v: string | null | undefined, fallback = "/beranda"): string {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || /[\r\n]/.test(v)) return fallback;
  return v;
}
