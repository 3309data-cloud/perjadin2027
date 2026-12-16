// Membaca berkas petugas (CSV/XLSX) di BROWSER → baris mentah {header: nilai}. Pustaka dimuat hanya saat dipakai.
export const MAX_IMPORT_ROWS = 3000;
export const SAMPLE_CSV = "\uFEFFNIP/Kode Sobat;Nama;Status;Pangkat/Gol\r\n199001012015011001;Budi Santoso;PNS;III/a\r\nS-0021;Sari Wulandari;Mitra;\r\n";

const isBlank = (r: Record<string, unknown>) => Object.values(r).every((v) => String(v ?? "").trim() === "");

/**
 * Mengembalikan baris mentah + jumlah baris berisi. Baris kosong di TENGAH sengaja dipertahankan agar nomor "Baris N" di pesan galat
 * sama dengan nomor baris di Excel/CSV pengguna (server mengabaikannya); baris kosong di UJUNG dipangkas.
 */
export async function readOfficerFile(file: File): Promise<{ rows: Record<string, unknown>[]; count: number }> {
  if (file.size > 5 * 1024 * 1024) throw new Error("Berkas terlalu besar (maksimal 5 MB).");
  const name = file.name.toLowerCase();
  let rows: Record<string, unknown>[];

  if (name.endsWith(".csv") || name.endsWith(".txt")) {
    const Papa = (await import("papaparse")).default;
    const text = (await file.text()).replace(/^\uFEFF/, "");                 // Excel "CSV UTF-8" menambah BOM
    const res = Papa.parse<Record<string, unknown>>(text, { header: true, skipEmptyLines: false, transformHeader: (h) => h.trim() }); // pemisah , ; atau tab terdeteksi otomatis
    rows = res.data;
  } else if (name.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    const data = await readSheet(file);
    if (data.length < 2) throw new Error("Berkas kosong atau hanya berisi judul kolom.");
    const header = data[0].map((c) => String(c ?? "").trim());
    rows = data.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] instanceof Date ? "" : (r[i] ?? "")])));
  } else if (name.endsWith(".xls")) {
    throw new Error("Format .xls (Excel lama) tidak didukung. Simpan ulang sebagai .xlsx atau .csv.");
  } else {
    throw new Error("Format berkas tidak didukung. Gunakan .csv atau .xlsx.");
  }

  while (rows.length && isBlank(rows[rows.length - 1])) rows.pop();
  const count = rows.filter((r) => !isBlank(r)).length;
  if (count === 0) throw new Error("Tidak ada baris data di berkas.");
  if (rows.length > MAX_IMPORT_ROWS) throw new Error(`Terlalu banyak baris (${rows.length}). Maksimal ${MAX_IMPORT_ROWS} per berkas; bagi menjadi beberapa berkas.`);
  return { rows, count };
}

export function downloadSampleCsv() {
  const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "contoh-petugas.csv" });
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
