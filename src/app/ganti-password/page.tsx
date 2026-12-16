import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { getCurrentOfficer } from "@/lib/auth/current";
import { homeFor } from "@/lib/auth/permissions";
import { safeNextPath } from "@/lib/auth/redirect";

export const metadata = { title: "Ganti password" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const cur = await getCurrentOfficer();
  if (!cur || cur.session.scope !== "full") redirect("/?reason=password");
  const home = homeFor(cur.officer.role);
  const next = safeNextPath((await searchParams).next, home);
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <p className="text-sm font-bold text-primary">{cur.officer.fullName}</p>
      <h1 className="mb-6 mt-1 text-title font-bold">Ganti password</h1>
      <ChangePasswordForm forced={cur.session.mustChangePassword === true} next={next} />
    </main>
  );
}
