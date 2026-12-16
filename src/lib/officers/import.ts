// Aman dipakai di client maupun server (tanpa dependensi server-only).
export interface OfficerRow { identifier: string; full_name: string; status: string | null; rank_group: string | null }
export interface RowError { row: number; message: string }

const ALIASES: Record<keyof OfficerRow, string[]> = {
  identifier: ["nip/kodesobat", "nip", "kodesobat", "kode", "id", "identifier", "nipkodesobat"],
  full_name:  ["nama", "namalengkap", "name", "fullname"],
  status:     ["status", "statuspegawai"],
  rank_group: ["pangkat/gol", "pangkatgol", "pangkat", "golongan", "gol", "pangkat/golongan"],
};
const norm = (h: string) => h.replace(/\uFEFF/g, "").toLowerCase().replace(/[\s_.\-]/g, "");

/** Petakan baris mentah (dari CSV/XLSX) ke OfficerRow dengan toleransi nama kolom. */
export function parseOfficerRows(raw: Record<string, unknown>[]) {
  const valid: OfficerRow[] = [];
  const errors: RowError[] = [];
  const seen = new Set<string>();

  raw.forEach((r, i) => {
    const row = i + 2; // baris 1 = header
    const lookup = (field: keyof OfficerRow) => {
      for (const [k, v] of Object.entries(r)) if (ALIASES[field].includes(norm(k))) return v;
      return undefined;
    };
    const str = (v: unknown) => (v == null ? "" : String(v).trim());
    const rawId = lookup("identifier");
    const identifier = str(rawId);
    const full_name = str(lookup("full_name"));

    if (!identifier && !full_name) return; // baris kosong
    if (!identifier) return errors.push({ row, message: "NIP/Kode Sobat kosong." });
    if (!full_name) return errors.push({ row, message: "Nama kosong." });
    if (typeof rawId === "number" && !Number.isSafeInteger(rawId))
      return errors.push({ row, message: "NIP terbaca sebagai angka dan kehilangan digit (rusak oleh Excel). Ubah kolom menjadi Teks lalu simpan ulang." });
    if (/e\+\d+/i.test(identifier))
      return errors.push({ row, message: `NIP "${identifier}" berformat ilmiah (rusak oleh Excel). Ubah kolom menjadi Teks.` });
    if (seen.has(identifier)) return errors.push({ row, message: `NIP/Kode Sobat ${identifier} duplikat di berkas.` });
    seen.add(identifier);

    valid.push({ identifier, full_name, status: str(lookup("status")) || null, rank_group: str(lookup("rank_group")) || null });
  });
  return { valid, errors };
}
