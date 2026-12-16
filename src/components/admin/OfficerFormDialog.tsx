"use client";
import { useEffect, useState } from "react";
import { Alert, Button, Checkbox, Dialog, Input, Select, useToast } from "@/components/ui";
import { ApiError } from "@/lib/client/api";
import { adminApi } from "@/lib/client/endpoints";
import type { AdminOfficerDto } from "@/lib/schemas";

/** Tambah (officer = null) atau ubah petugas. NIP/Kode tidak bisa diubah setelah dibuat (menjadi kunci identitas). */
export function OfficerFormDialog({ open, officer, isMe, statusOptions, onClose, onSaved }: {
  open: boolean; officer: AdminOfficerDto | null; isMe: boolean; statusOptions: string[]; onClose: () => void; onSaved: () => void;
}) {
  const toast = useToast();
  const [f, setF] = useState({ identifier: "", fullName: "", status: "", rankGroup: "", role: "petugas", isActive: true });
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ identifier?: string; fullName?: string; form?: string }>({});

  useEffect(() => {
    if (!open) return;
    setErrs({}); setBusy(false);
    setF(officer ? { identifier: officer.identifier, fullName: officer.fullName, status: officer.status ?? "", rankGroup: officer.rankGroup ?? "", role: officer.role, isActive: officer.isActive }
      : { identifier: "", fullName: "", status: "", rankGroup: "", role: "petugas", isActive: true });
  }, [open, officer]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function save() {
    const n: typeof errs = {};
    if (!officer && !f.identifier.trim()) n.identifier = "NIP/Kode wajib diisi.";
    if (!f.fullName.trim()) n.fullName = "Nama wajib diisi.";
    setErrs(n);
    if (Object.keys(n).length) return;
    setBusy(true);
    try {
      if (officer) await adminApi.updateOfficer(officer.id, { fullName: f.fullName, status: f.status, rankGroup: f.rankGroup, role: f.role as AdminOfficerDto["role"], isActive: f.isActive });
      else await adminApi.createOfficer({ identifier: f.identifier, fullName: f.fullName, status: f.status, rankGroup: f.rankGroup });
      toast.success(officer ? "Perubahan disimpan." : "Petugas ditambahkan.");
      onSaved();
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.code === "duplicate_identifier") setErrs({ identifier: e.message });
      else if (e instanceof ApiError && ["self_modification", "last_admin"].includes(e.code)) setErrs({ form: e.message });
      else toast.error(e, "Gagal menyimpan. Coba lagi.");
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={officer ? "Ubah petugas" : "Tambah petugas"}
      footer={<><Button variant="secondary" onClick={onClose} disabled={busy}>Batal</Button><Button onClick={save} loading={busy}>Simpan</Button></>}>
      <div className="grid gap-4">
        {errs.form && <Alert tone="danger" title="Tidak dapat menyimpan">{errs.form}</Alert>}
        <Input label="NIP / Kode Sobat" value={f.identifier} onChange={set("identifier")} disabled={!!officer} error={errs.identifier} required
          hint={officer ? "Tidak dapat diubah." : undefined} />
        <Input label="Nama lengkap" value={f.fullName} onChange={set("fullName")} error={errs.fullName} required autoComplete="off" />
        <Input label="Status" value={f.status} onChange={set("status")} list="status-options" hint="Mis. PNS, PPPK, Mitra." />
        <datalist id="status-options">{statusOptions.map((s) => <option key={s} value={s} />)}</datalist>
        <Input label="Pangkat / Golongan" value={f.rankGroup} onChange={set("rankGroup")} />
        {officer ? (
          <>
            <Select label="Peran" value={f.role} onChange={set("role")} disabled={isMe} placeholder={false} hint={isMe ? "Peran akun Anda sendiri tidak dapat diubah." : "Ketua Tim: dapat menambah kegiatan, mengatur peserta & jatah, membuat laporan atas nama petugas, dan menghapus laporan petugas. Wajib masuk dengan password."}>
              <option value="petugas">Petugas</option><option value="ketua_tim">Ketua Tim</option><option value="admin">Admin</option>
            </Select>
            <Checkbox label="Akun aktif" checked={f.isActive} disabled={isMe} onChange={(e) => setF((v) => ({ ...v, isActive: e.target.checked }))}
              hint="Petugas nonaktif tidak muncul di pemilihan nama dan tidak bisa masuk." />
          </>
        ) : (
          <Alert tone="info" title="Password awal">Petugas baru memakai password awal sistem dan wajib menggantinya saat pertama kali masuk dengan password.</Alert>
        )}
      </div>
    </Dialog>
  );
}
