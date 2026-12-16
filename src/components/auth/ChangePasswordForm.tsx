"use client";
import { useState } from "react";
import { Alert, Button, Input, useToast } from "@/components/ui";
import { ApiError } from "@/lib/client/api";
import { sessionApi } from "@/lib/client/endpoints";

export function ChangePasswordForm({ forced, next }: { forced: boolean; next: string }) {
  const toast = useToast();
  const [oldPw, setOld] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ old?: string; pw?: string; pw2?: string }>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n: typeof errs = {};
    if (!oldPw) n.old = "Isi password lama.";
    if (pw.length < 8) n.pw = "Minimal 8 karakter.";
    else if (pw === oldPw) n.pw = "Password baru harus berbeda dari password lama.";
    if (pw2 !== pw) n.pw2 = "Konfirmasi tidak sama dengan password baru.";
    setErrs(n);
    if (Object.keys(n).length) return;
    setBusy(true);
    try { await sessionApi.changePassword({ oldPassword: oldPw, newPassword: pw }); window.location.assign(next); }
    catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.code === "invalid_credentials") setErrs({ old: err.message });
      else if (err instanceof ApiError && err.code === "weak_password") setErrs({ pw: err.message });
      else toast.error(err, "Gagal mengganti password. Coba lagi.");
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      {forced && <Alert tone="info" title="Ganti password awal dulu">Password awal dipakai bersama dan mudah ditebak. Buat password baru sebelum melanjutkan.</Alert>}
      <Input label="Password lama" type="password" value={oldPw} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" error={errs.old} />
      <Input label="Password baru" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" error={errs.pw} hint="Minimal 8 karakter, berbeda dari password lama dan password awal." />
      <Input label="Ulangi password baru" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" error={errs.pw2} />
      <Button type="submit" full loading={busy}>Simpan password baru</Button>
      {!forced && <Button variant="ghost" onClick={() => window.location.assign(next)} disabled={busy}>Batal</Button>}
    </form>
  );
}
