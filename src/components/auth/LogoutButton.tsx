"use client";
import { useState } from "react";
import { Button, useToast } from "@/components/ui";
import { sessionApi } from "@/lib/client/endpoints";

export function LogoutButton() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try { await sessionApi.logout(); window.location.assign("/"); }
    catch (e) { setBusy(false); toast.error(e, "Gagal keluar. Coba lagi."); }
  }
  return <Button size="sm" variant="ghost" loading={busy} onClick={logout}>Keluar</Button>;
}
