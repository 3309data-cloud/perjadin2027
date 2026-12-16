import { redirect } from "next/navigation";
import { PetugasShell } from "@/components/layout";
import { UserChip } from "@/components/auth/UserChip";
import { getCurrentOfficer } from "@/lib/auth/current";

export default async function PetugasLayout({ children }: { children: React.ReactNode }) {
  const cur = await getCurrentOfficer();
  if (!cur) redirect("/?reason=expired");
  return <PetugasShell userSlot={<UserChip name={cur.officer.fullName} />}>{children}</PetugasShell>;
}
