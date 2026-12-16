import { Alert } from "@/components/ui";
export const metadata = { title: "Dashboard" };
export default function Page() {
  return (
    <div className="grid gap-4">
      <h1 className="text-title font-bold">Dashboard</h1>
      <Alert tone="info" title="Halaman ini dibangun pada tahap berikutnya">Menu di sebelah kiri akan aktif satu per satu seiring selesainya tiap tahap pengembangan.</Alert>
    </div>
  );
}
