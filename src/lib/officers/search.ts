/** Buang karakter yang bermakna khusus di filter PostgREST (, ( ) * % _ \) — aman dipakai klien maupun server. */
export function sanitizeSearch(raw: string, max = 50) {
  return raw.replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, max);
}
