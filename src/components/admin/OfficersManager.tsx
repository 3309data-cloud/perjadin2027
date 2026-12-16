"use client";
import { useEffect, useState } from "react";
import { FileUp, UserPlus } from "lucide-react";
import { Alert, Badge, Button, Card, Dialog, EmptyState, Input, Select, Table, useToast } from "@/components/ui";
import { ApiError } from "@/lib/client/api";
import { adminApi } from "@/lib/client/endpoints";
import { ROLE_LABEL } from "@/lib/auth/permissions";
import type { AdminOfficerDto, ListOfficersResponse } from "@/lib/schemas";
import { ImportOfficersDialog } from "./ImportOfficersDialog";
import { OfficerFormDialog } from "./OfficerFormDialog";

const PAGE_SIZE = 25;
interface Confirm { title: string; body: string; label: string; danger?: boolean; run: () => Promise<string> }

function Badges({ o }: { o: AdminOfficerDto }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {o.role !== "petugas" && <Badge tone="info">{ROLE_LABEL[o.role]}</Badge>}
      <Badge tone={o.isActive ? "ok" : "neutral"}>{o.isActive ? "Aktif" : "Nonaktif"}</Badge>
      {o.locked && <Badge tone="warn">Terkunci</Badge>}
      {o.mustChangePassword && <Badge tone="warn">Password awal</Badge>}
    </span>
  );
}

export function OfficersManager({ meId }: { meId: string }) {
  const toast = useToast();
  const [f, setF] = useState({ q: "", status: "", role: "", active: "all" });
  const [dq, setDq] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListOfficersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [editing, setEditing] = useState<AdminOfficerDto | "new" | null>(null);
  const [importing, setImporting] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [showFilters, setShowFilters] = useState(false);   // hanya berpengaruh di layar sempit

  useEffect(() => { const t = setTimeout(() => { setDq(f.q.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [f.q]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true); setLoadError(null);
    adminApi.listOfficers({ q: dq, status: f.status, role: f.role, active: f.active, page, pageSize: PAGE_SIZE }, ctrl.signal)
      .then(setData)
      .catch((e) => { if (!(e instanceof ApiError && e.code === "aborted")) setLoadError(e instanceof ApiError ? e.message : "Gagal memuat daftar."); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [dq, f.status, f.role, f.active, page, tick]);

  const reload = () => setTick((t) => t + 1);
  const setFilter = (k: "status" | "role" | "active") => (e: React.ChangeEvent<HTMLSelectElement>) => { setF((v) => ({ ...v, [k]: e.target.value })); setPage(1); };
  const filtered = !!(dq || f.status || f.role || f.active !== "all");
  const activeFilters = [f.status, f.role, f.active !== "all" ? f.active : ""].filter(Boolean).length;

  const askReset = (o: AdminOfficerDto) => setConfirm({
    title: "Reset password?", label: "Reset password", danger: true,
    body: `Password ${o.fullName} dikembalikan ke password awal dan akun dibuka kuncinya. ${o.fullName} wajib menggantinya saat masuk dengan password berikutnya.`,
    run: async () => { await adminApi.setOfficerPassword(o.id); return `Password ${o.fullName} direset ke password awal.`; },
  });
  const askActive = (o: AdminOfficerDto) => o.isActive
    ? setConfirm({ title: "Nonaktifkan petugas?", label: "Nonaktifkan", danger: true,
        body: `${o.fullName} tidak akan muncul di pemilihan nama dan tidak bisa masuk. Laporan miliknya tetap tersimpan. Bisa diaktifkan kembali kapan saja.`,
        run: async () => { await adminApi.updateOfficer(o.id, { isActive: false }); return `${o.fullName} dinonaktifkan.`; } })
    : adminApi.updateOfficer(o.id, { isActive: true }).then(() => { toast.success(`${o.fullName} diaktifkan kembali.`); reload(); }).catch((e) => toast.error(e));

  async function runConfirm() {
    if (!confirm) return;
    setConfirmBusy(true);
    try { toast.success(await confirm.run()); setConfirm(null); reload(); }
    catch (e) { toast.error(e); }
    finally { setConfirmBusy(false); }
  }

  const Actions = ({ o }: { o: AdminOfficerDto }) => (
    <span className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" onClick={() => setEditing(o)}>Ubah</Button>
      <Button size="sm" variant="secondary" onClick={() => askReset(o)}>Reset password</Button>
      {o.id !== meId && <Button size="sm" variant="ghost" onClick={() => askActive(o)}>{o.isActive ? "Nonaktifkan" : "Aktifkan"}</Button>}
    </span>
  );

  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-title font-bold">Petugas</h1>
          <p className="text-ink-soft">{data ? `${total} petugas${filtered ? " sesuai filter" : " terdaftar"}` : "Memuat…"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setImporting(true)}><FileUp aria-hidden className="size-5" />Impor dari berkas</Button>
          <Button onClick={() => setEditing("new")}><UserPlus aria-hidden className="size-5" />Tambah petugas</Button>
        </div>
      </div>

      <Card className="grid gap-3 sm:grid-cols-4">
        <Input className="sm:col-span-4" label="Cari" placeholder="Nama atau NIP/Kode…" value={f.q} onChange={(e) => setF((v) => ({ ...v, q: e.target.value }))} autoComplete="off" />
        <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} aria-controls="filter-lanjutan"
          className="min-h-11 text-left font-bold text-primary underline underline-offset-4 sm:hidden">
          {showFilters ? "Sembunyikan filter" : "Filter lanjutan"}{activeFilters > 0 && !showFilters ? ` (${activeFilters} aktif)` : ""}
        </button>
        <div id="filter-lanjutan" className={showFilters ? "grid gap-3 sm:contents" : "hidden sm:contents"}>
          <Select label="Status" value={f.status} onChange={setFilter("status")} placeholder={false}>
          <option value="">Semua status</option>{data?.statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select label="Peran" value={f.role} onChange={setFilter("role")} placeholder={false}>
          <option value="">Semua peran</option><option value="petugas">Petugas</option><option value="ketua_tim">Ketua Tim</option><option value="admin">Admin</option>
          </Select>
          <Select label="Keaktifan" value={f.active} onChange={setFilter("active")} placeholder={false}>
          <option value="all">Semua</option><option value="true">Aktif</option><option value="false">Nonaktif</option>
          </Select>
              </div>
      </Card>

      {loadError && <Alert tone="danger" title="Daftar tidak dapat dimuat" action={<Button size="sm" variant="secondary" onClick={reload}>Coba lagi</Button>}>{loadError}</Alert>}

      <div aria-busy={loading} className={loading && data ? "opacity-60 transition-opacity" : undefined}>
        {data && data.items.length === 0 && !loadError && (
          filtered
            ? <EmptyState title="Tidak ada petugas yang cocok">Ubah kata kunci atau filter pencarian.</EmptyState>
            : <EmptyState title="Belum ada petugas" action={<Button onClick={() => setImporting(true)}>Impor dari berkas</Button>}>Impor daftar petugas dari CSV/Excel, atau tambahkan satu per satu.</EmptyState>
        )}
        {data && data.items.length > 0 && (
          <>
            <ul className="grid gap-3 sm:hidden">
              {data.items.map((o) => (
                <li key={o.id} className="grid gap-2 rounded-surface border border-line bg-surface p-4">
                  <div><p className="font-bold">{o.fullName}</p><p className="text-sm text-ink-soft">{o.identifier}</p>
                    {(o.status || o.rankGroup) && <p className="text-sm text-ink-soft">{[o.status, o.rankGroup].filter(Boolean).join(" · ")}</p>}</div>
                  <Badges o={o} /><Actions o={o} />
                </li>
              ))}
            </ul>
            <Table className="hidden sm:block">
              <thead><tr><th>Petugas</th><th>Status / Pangkat</th><th>Keadaan</th><th>Aksi</th></tr></thead>
              <tbody>{data.items.map((o) => (
                <tr key={o.id}>
                  <td><div className="font-bold">{o.fullName}</div><div className="text-sm text-ink-soft">{o.identifier}</div></td>
                  <td>{[o.status, o.rankGroup].filter(Boolean).join(" · ") || <span className="text-ink-soft">—</span>}</td>
                  <td><Badges o={o} /></td>
                  <td><Actions o={o} /></td>
                </tr>))}
              </tbody>
            </Table>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.9375rem] text-ink-soft">Menampilkan {from}–{to} dari {total}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>Sebelumnya</Button>
                <Button size="sm" variant="secondary" disabled={to >= total || loading} onClick={() => setPage((p) => p + 1)}>Berikutnya</Button>
              </div>
            </div>
          </>
        )}
      </div>

      <OfficerFormDialog open={editing !== null} officer={editing === "new" ? null : editing} isMe={editing !== null && editing !== "new" && editing.id === meId}
        statusOptions={data?.statusOptions ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <ImportOfficersDialog open={importing} onClose={() => setImporting(false)} onDone={() => { setImporting(false); setPage(1); reload(); }} />
      <Dialog open={confirm !== null} onClose={() => !confirmBusy && setConfirm(null)} title={confirm?.title ?? ""}
        footer={<><Button variant="secondary" onClick={() => setConfirm(null)} disabled={confirmBusy}>Batal</Button>
          <Button variant={confirm?.danger ? "danger" : "primary"} onClick={runConfirm} loading={confirmBusy}>{confirm?.label}</Button></>}>
        <p>{confirm?.body}</p>
      </Dialog>
    </div>
  );
}
