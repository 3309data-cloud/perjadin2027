"use client";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Alert, Button, Input, useToast } from "@/components/ui";
import { ApiError } from "@/lib/client/api";
import { officersApi, sessionApi } from "@/lib/client/endpoints";
import { isStaff } from "@/lib/auth/permissions";
import type { OfficerOption, StartSessionResponse } from "@/lib/schemas";

export type LoginReason = "admin" | "expired" | "password" | undefined;
const LAST_KEY = "perjadin:last-officer";

const readLast = (): OfficerOption | null => { try { const v = localStorage.getItem(LAST_KEY); return v ? (JSON.parse(v) as OfficerOption) : null; } catch { return null; } };
const writeLast = (o: OfficerOption | null) => { try { o ? localStorage.setItem(LAST_KEY, JSON.stringify(o)) : localStorage.removeItem(LAST_KEY); } catch { /* mode privat */ } };
const subtitle = (o: OfficerOption) => [o.status, o.rankGroup, `NIP/Kode …${o.idHint}`].filter(Boolean).join(" · ");

function Row({ o, onPick }: { o: OfficerOption; onPick: (o: OfficerOption) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onPick(o)}
        className="flex min-h-14 w-full items-center gap-3 rounded-surface border border-line bg-surface px-4 py-2 text-left transition-colors hover:bg-primary-soft">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{o.fullName}</span>
          <span className="block truncate text-sm text-ink-soft">{subtitle(o)}</span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-soft" />
      </button>
    </li>
  );
}

const REASON: Record<NonNullable<LoginReason>, { tone: "info" | "warn"; title: string; body?: string }> = {
  admin: { tone: "warn", title: "Halaman itu khusus admin atau ketua tim", body: "Masuk dengan akun admin atau ketua tim untuk melanjutkan." },
  expired: { tone: "info", title: "Sesi Anda sudah berakhir", body: "Pilih nama Anda lagi untuk melanjutkan." },
  password: { tone: "info", title: "Masukkan password Anda", body: "Pilih nama Anda lalu isi password untuk melanjutkan." },
};

export function LoginForm({ next, reason }: { next: string; reason?: LoginReason }) {
  const toast = useToast();
  const [mode, setMode] = useState<"petugas" | "admin">(reason === "admin" ? "admin" : "petugas");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<OfficerOption[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<OfficerOption | null>(null);
  const [last, setLast] = useState<OfficerOption | null>(null);
  const [password, setPassword] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | undefined>();

  useEffect(() => { setLast(readLast()); }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults(null); setSearchError(null); setSearching(false); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true); setSearchError(null);
      try { setResults((await officersApi.search(term, ctrl.signal)).officers); }
      catch (e) { if (!(e instanceof ApiError && e.code === "aborted")) setSearchError(e instanceof ApiError ? e.message : "Gagal mencari. Coba lagi."); }
      finally { if (!ctrl.signal.aborted) setSearching(false); }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const homeFor = (role: StartSessionResponse["role"]) =>
    isStaff(role) ? (next.startsWith("/admin") ? next : "/admin/dashboard") : next && !next.startsWith("/admin") ? next : "/beranda";

  function done(res: StartSessionResponse, who?: OfficerOption) {
    if (who) writeLast(who);
    const home = homeFor(res.role);
    window.location.assign(res.mustChangePassword ? `/ganti-password?next=${encodeURIComponent(home)}` : home);   // busy tetap true selama pindah halaman
  }
  function onError(e: unknown) {
    setBusy(false);
    if (e instanceof ApiError && ["invalid_credentials", "locked"].includes(e.code)) setFieldError(e.message);
    else if (e instanceof ApiError && e.code === "password_required") setFieldError("Password wajib diisi.");
    else toast.error(e, "Gagal masuk. Coba lagi.");
  }

  async function submitOfficer(o: OfficerOption, pw: string) {
    setBusy(true); setFieldError(undefined);
    try { done(await sessionApi.start({ officerId: o.id, ...(pw ? { password: pw } : {}) }), o); } catch (e) { onError(e); }
  }
  async function submitAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim() || !password) { setFieldError("Isi NIP/kode/username dan password."); return; }
    setBusy(true); setFieldError(undefined);
    try { done(await sessionApi.start({ identifier: identifier.trim(), password })); } catch (err) { onError(err); }
  }
  const pick = (o: OfficerOption) => { setSelected(o); setPassword(""); setFieldError(undefined); };
  const back = () => { setSelected(null); setPassword(""); setFieldError(undefined); };

  const note = reason ? REASON[reason] : null;
  return (
    <div className="grid gap-5">
      {note && <Alert tone={note.tone} title={note.title}>{note.body}</Alert>}

      {mode === "admin" ? (
        <form onSubmit={submitAdmin} className="grid gap-4" noValidate>
          <h2 className="text-heading font-bold">Masuk sebagai admin / ketua tim</h2>
          <Input label="NIP / Kode / Username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoCapitalize="none" />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" error={fieldError} />
          <Button type="submit" full loading={busy}>Masuk</Button>
        </form>
      ) : selected ? (
        <form onSubmit={(e) => { e.preventDefault(); submitOfficer(selected, password); }} className="grid gap-4" noValidate>
          <div>
            <p className="text-sm text-ink-soft">Masuk sebagai</p>
            <p className="text-heading font-bold">{selected.fullName}</p>
            <p className="text-sm text-ink-soft">{subtitle(selected)}</p>
          </div>
          <Input label="Password (opsional)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" error={fieldError}
            hint="Kosongkan untuk membuat laporan baru. Isi password untuk mengubah atau menghapus laporan yang sudah dikirim." />
          <Button type="submit" full loading={busy}>{password ? "Masuk dengan password" : "Lanjutkan"}</Button>
          <Button variant="ghost" onClick={back} disabled={busy}>Bukan Anda? Pilih nama lain</Button>
        </form>
      ) : (
        <div className="grid gap-4">
          {last && q.trim().length < 2 && (
            <div>
              <p className="mb-2 text-sm text-ink-soft">Terakhir digunakan di perangkat ini</p>
              <ul><Row o={last} onPick={pick} /></ul>
            </div>
          )}
          <Input label="Cari nama Anda" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search"
            hint="Ketik minimal 2 huruf nama, atau awal NIP/Kode Sobat." />
          <div aria-live="polite">
            {searching && <p className="text-ink-soft">Mencari…</p>}
            {searchError && <Alert tone="danger" title="Pencarian gagal">{searchError}</Alert>}
            {!searching && !searchError && results && results.length === 0 && (
              <Alert tone="info" title="Nama tidak ditemukan">Periksa ejaan, atau hubungi admin bila nama Anda belum terdaftar.</Alert>
            )}
            {!searching && results && results.length > 0 && (
              <>
                <p className="mb-2 text-sm text-ink-soft">{results.length} hasil{results.length === 20 ? " (persempit pencarian bila perlu)" : ""}</p>
                <ul className="grid gap-2">{results.map((o) => <Row key={o.id} o={o} onPick={pick} />)}</ul>
              </>
            )}
          </div>
        </div>
      )}

      {!selected && (
        <button type="button" className="min-h-11 text-left font-bold text-primary underline underline-offset-4"
          onClick={() => { setMode(mode === "admin" ? "petugas" : "admin"); setFieldError(undefined); setPassword(""); }}>
          {mode === "admin" ? "← Kembali ke pemilihan petugas" : "Masuk sebagai admin / ketua tim"}
        </button>
      )}
      {selected && last?.id === selected.id && (
        <button type="button" className="min-h-11 text-left text-sm text-ink-soft underline underline-offset-4" onClick={() => { writeLast(null); setLast(null); }}>Lupakan nama ini di perangkat</button>
      )}
    </div>
  );
}
