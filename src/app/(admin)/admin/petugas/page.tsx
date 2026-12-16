import { OfficersManager } from "@/components/admin/OfficersManager";
import { requirePageRole } from "@/lib/auth/current";

export const metadata = { title: "Petugas" };
export default async function Page() {
  const cur = await requirePageRole(["admin"]);
  return <OfficersManager meId={cur.officer.id} />;
}
