import Link from "next/link";
import { Alert, Card } from "@/components/ui";
import { getCurrentOfficer } from "@/lib/auth/current";

export const metadata = { title: "Beranda" };

export default async function Page() {
  const cur = (await getCurrentOfficer())!;
  const draft = cur.session.scope === "draft";
  return (
    <div className="grid gap-4">
      <h1 className="text-title font-bold">Halo, {cur.officer.fullName.split(" ")[0]}</h1>
      <Alert tone={draft ? "info" : "ok"} title={draft ? "Anda masuk tanpa password" : "Anda masuk dengan password"}>
        {draft ? "Anda dapat membuat dan mengisi laporan. Untuk mengubah atau menghapus laporan yang sudah dikirim, masuk dengan password." : "Anda dapat mengubah dan menghapus laporan milik Anda."}
        {draft && <div className="mt-2"><Link href="/?reason=password" className="font-bold underline underline-offset-4">Masuk dengan password</Link></div>}
      </Alert>
      <Card><p className="text-ink-soft">Daftar kegiatan, jatah, dan formulir laporan dibangun pada tahap berikutnya (WP-4.3).</p></Card>
    </div>
  );
}
