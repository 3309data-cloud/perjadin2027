import { redirect } from "next/navigation";
import { LoginForm, type LoginReason } from "@/components/auth/LoginForm";
import { getCurrentOfficer } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/permissions";
import { safeNextPath } from "@/lib/auth/redirect";

export const metadata = { title: "Masuk" };
const REASONS = ["admin", "expired", "password"] as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const sp = await searchParams;
  const reason = REASONS.find((r) => r === sp.reason) as LoginReason;
  const next = safeNextPath(sp.next, "");

  // Sudah masuk dan tidak sedang diminta masuk ulang → langsung ke beranda masing-masing.
  if (!reason) {
    const cur = await getCurrentOfficer().catch(() => null);
    if (cur) redirect(cur.session.mustChangePassword ? "/ganti-password" : isStaff(cur.officer.role) && cur.session.scope === "full" ? "/admin/dashboard" : "/beranda");
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <p className="text-sm font-bold text-primary">Laporan Perjalanan Dinas</p>
      <h1 className="mb-6 mt-1 text-title font-bold">Siapa yang mengisi laporan?</h1>
      <LoginForm next={next} reason={reason} />
    </main>
  );
}
