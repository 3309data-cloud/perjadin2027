"use client";
import { useEffect, useState } from "react";
import { FileUp } from "lucide-react";
import { Alert, Badge, Button, Dialog, useToast } from "@/components/ui";
import { ApiError } from "@/lib/client/api";
import { adminApi } from "@/lib/client/endpoints";
import { downloadSampleCsv, readOfficerFile } from "@/lib/client/read-officer-file";
import type { ImportOfficersResponse } from "@/lib/schemas";

/** Impor 3 langkah: pilih berkas → pratinjau (dry-run: baru/diperbarui/tetap/baris bermasalah) → impor. */
export function ImportOfficersDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [count, setCount] = useState(0);
  const [preview, setPreview] = useState<ImportOfficersResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"read" | "import" | null>(null);

  useEffect(() => { if (open) { setFile(null); setRows([]); setCount(0); setPreview(null); setError(null); setBusy(null); } }, [open]);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setFile(f); setPreview(null); setError(null); setBusy("read");
    try {
      const r = await readOfficerFile(f);
      setRows(r.rows); setCount(r.count);
      setPreview(await adminApi.importOfficers(r.rows, true));
    } catch (e) {
      if (e instanceof ApiError && e.code === "empty_import") setPreview({ inserted: 0, updated: 0, unchanged: 0, dryRun: true, errors: (e.extra.errors as ImportOfficersResponse["errors"]) ?? [] });
      else setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : "Berkas tidak dapat dibaca.");
    } finally { setBusy(null); }
  }

  async function run() {
    setBusy("import");
    try {
      const r = await adminApi.importOfficers(rows, false);
      toast.success(`Impor selesai: ${r.inserted} baru, ${r.updated} diperbarui.`);
      onDone();
    } catch (e) { setBusy(null); toast.error(e, "Impor gagal. Coba lagi."); }
  }

  const importable = preview ? preview.inserted + preview.updated : 0;
  return (
    <Dialog open={open} onClose={busy ? () => {} : onClose} title="Impor petugas dari berkas" size="lg"
      footer={<><Button variant="secondary" onClick={onClose} disabled={busy === "import"}>Batal</Button>
        <Button onClick={run} loading={busy === "import"} disabled={!preview || importable === 0 || busy === "read"}>{importable ? `Impor ${importable} petugas` : "Impor"}</Button></>}>
      <div className="grid gap-4">
        <div className="text-[0.9375rem]">
          <p>Berkas <b>.csv</b> atau <b>.xlsx</b> dengan baris pertama berisi judul kolom: <b>NIP/Kode Sobat</b>, <b>Nama</b>, <b>Status</b>, <b>Pangkat/Gol</b>.</p>
          <p className="mt-1 text-ink-soft">Penting: ubah format kolom NIP menjadi <b>Teks</b> di Excel, kalau tidak NIP 18 digit akan rusak. Petugas yang sudah ada hanya diperbarui datanya; password dan peran tidak disentuh.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-control border border-line-strong bg-surface px-5 font-bold hover:bg-primary-soft has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary">
            <FileUp aria-hidden className="size-5" />{file ? "Ganti berkas" : "Pilih berkas"}
            <input type="file" className="sr-only" accept=".csv,.txt,.xlsx,text/csv" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <Button variant="ghost" onClick={downloadSampleCsv}>Unduh contoh CSV</Button>
        </div>
        {file && <p className="text-sm text-ink-soft">Berkas: <b>{file.name}</b>{busy === "read" ? " — memeriksa…" : count ? ` — ${count} baris` : ""}</p>}
        {error && <Alert tone="danger" title="Berkas tidak dapat dipakai">{error}</Alert>}
        {preview && (
          <div className="grid gap-3" aria-live="polite">
            <div className="flex flex-wrap gap-2">
              <Badge tone="ok">{preview.inserted} baru</Badge>
              <Badge tone="info">{preview.updated} diperbarui</Badge>
              <Badge>{preview.unchanged} tidak berubah</Badge>
              {preview.errors.length > 0 && <Badge tone="danger">{preview.errors.length} baris bermasalah</Badge>}
            </div>
            {preview.errors.length > 0 && (
              <Alert tone="warn" title="Baris berikut dilewati">
                <ul className="mt-1 grid gap-1">
                  {preview.errors.slice(0, 15).map((e) => <li key={e.row}><b>Baris {e.row}:</b> {e.message}</li>)}
                  {preview.errors.length > 15 && <li>…dan {preview.errors.length - 15} baris lainnya.</li>}
                </ul>
              </Alert>
            )}
            {importable === 0 && preview.errors.length === 0 && <Alert tone="info" title="Tidak ada yang perlu diimpor">Semua petugas di berkas sudah terdaftar dengan data yang sama.</Alert>}
          </div>
        )}
      </div>
    </Dialog>
  );
}
