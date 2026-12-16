import { redirect } from "next/navigation";
import { AdminShell } from "@/components/layout";
import { UserChip } from "@/components/auth/UserChip";
import { getCurrentOfficer } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/permissions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cur = await getCurrentOfficer();
  if (!cur || !isStaff(cur.officer.role) || cur.session.scope !== "full") redirect("/?reason=admin");
  return <AdminShell role={cur.officer.role} userSlot={<UserChip name={cur.officer.fullName} />}>{children}</AdminShell>;
}
