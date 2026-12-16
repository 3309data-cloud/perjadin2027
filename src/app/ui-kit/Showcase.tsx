"use client";
import { useState } from "react";
import { Alert, Badge, Button, Card, Dialog, EmptyState, Input, Progress, Select, Stepper, Table, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/client/api";

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-3 mt-10 text-heading font-bold">{children}</h2>;

export function Showcase() {
  const [dlg, setDlg] = useState(false);
  const [step, setStep] = useState(2);
  const [kec, setKec] = useState("");
  const toast = useToast();
  const [n, setN] = useState(0);
  return (
    <div>
      <H>Tombol</H>
      <div className="flex flex-wrap gap-3">
        <Button>Kirim laporan</Button><Button variant="secondary">Simpan draft</Button>
        <Button variant="ghost">Lewati</Button><Button variant="danger">Hapus laporan</Button>
        <Button loading>Mengunggah</Button><Button disabled>Nonaktif</Button><Button size="sm" variant="secondary">Kecil</Button>
      </div>

      <H>Isian</H>
      <Card className="grid gap-4">
        <Select label="Kecamatan" required value={kec} onChange={(e) => setKec(e.target.value)} placeholder="Pilih kecamatan">
          <option value="a">Banjarsari</option><option value="b">Laweyan</option>
        </Select>
        <Input label="Nama petugas" placeholder="Cari nama…" hint="Ketik minimal 3 huruf." />
        <Input label="Tanggal kunjungan" type="date" error="Tanggal tidak boleh di masa depan." />
        <Textarea label="Ringkasan kegiatan" hint="Tulis urutan kegiatan beserta jamnya." placeholder={"07.00–08.00 Koordinasi dengan perangkat desa"} />
      </Card>

      <H>Progres jatah (pita ukur)</H>
      <Card className="grid gap-5">
        {([["Belum mulai", 0, 5], ["Berjalan", 3, 5], ["Tuntas", 5, 5], ["Melebihi jatah", 7, 5], ["Jatah besar", 14, 20]] as const).map(([l, v, m]) => (
          <div key={l}><div className="mb-1.5 flex justify-between text-[0.9375rem]"><span>{l}</span><span className="font-bold">{v} dari {m}</span></div><Progress value={v} max={m} label={`${l}: ${v} dari ${m}`} /></div>
        ))}
      </Card>

      <H>Langkah</H>
      <Card><Stepper steps={["Kegiatan & tanggal", "Tujuan", "Lokasi", "Foto", "Tinjau & kirim"]} current={step} onSelect={setStep} /></Card>

      <H>Status & pesan</H>
      <div className="mb-4 flex flex-wrap gap-2"><Badge>Draft</Badge><Badge tone="info">Terkirim</Badge><Badge tone="ok">Terverifikasi</Badge><Badge tone="warn">Perlu revisi</Badge><Badge tone="danger">Melebihi jatah</Badge></div>
      <div className="grid gap-3">
        <Alert tone="warn" title="Anda sudah punya laporan di tanggal ini" action={<Button size="sm" variant="secondary">Buka laporan</Button>}>Satu petugas hanya boleh memiliki satu laporan per tanggal.</Alert>
        <Alert tone="danger" title="Foto gagal diunggah">Koneksi terputus. Foto tetap tersimpan di HP; ketuk Coba lagi.</Alert>
        <Alert tone="ok" title="Laporan terkirim" />
        <Alert tone="info" title="Sisa jatah Anda 2 dari 5" />
      </div>

      <H>Tabel</H>
      <Table><thead><tr><th>Petugas</th><th>Jatah</th><th>Terkirim</th></tr></thead>
        <tbody><tr><td>Budi Santoso</td><td>5</td><td>3</td></tr><tr><td>Sari Wulandari</td><td>5</td><td>5</td></tr></tbody></Table>

      <H>Pemberitahuan (toast)</H>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => toast.success("Laporan tersimpan.")}>Sukses</Button>
        <Button variant="secondary" onClick={() => toast.info("Draft disimpan otomatis.")}>Info</Button>
        <Button variant="secondary" onClick={() => toast.warn("Jatah Anda untuk kegiatan ini sudah terpakai.")}>Peringatan</Button>
        <Button variant="secondary" onClick={() => toast.error(new ApiError(409, "duplicate_report", "Anda sudah memiliki laporan pada tanggal ini."))}>Galat API</Button>
        <Button variant="secondary" onClick={() => toast.error(new Error("detail teknis"), "Gagal menyimpan. Coba lagi.")}>Galat tak dikenal</Button>
        <Button variant="secondary" onClick={() => { setN(n + 1); toast.info(`Pesan nomor ${n + 1}`); }}>Pesan berbeda</Button>
      </div>

      <H>Kondisi kosong & dialog</H>
      <EmptyState title="Belum ada kegiatan aktif" action={<Button variant="secondary" onClick={() => setDlg(true)}>Buka dialog</Button>}>Kegiatan yang sedang berjalan dan mengikutsertakan Anda akan muncul di sini.</EmptyState>
      <Dialog open={dlg} onClose={() => setDlg(false)} title="Hapus laporan ini?"
        footer={<><Button variant="secondary" onClick={() => setDlg(false)}>Batal</Button><Button variant="danger" onClick={() => setDlg(false)}>Hapus laporan</Button></>}>
        <p>Laporan dan foto di dalamnya akan dihapus. Admin masih bisa memulihkannya.</p>
        <Button className="mt-4" size="sm" variant="secondary" onClick={() => toast.error(new ApiError(502, "drive_error", "Gagal menghapus foto di Google Drive."))}>Uji toast di atas dialog</Button>
      </Dialog>
    </div>
  );
}
