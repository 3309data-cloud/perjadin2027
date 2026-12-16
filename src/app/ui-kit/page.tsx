import Link from "next/link";
import { devOnly } from "./Guard";
import { Showcase } from "./Showcase";

export const metadata = { title: "Galeri komponen" };
export default function Page() {
  devOnly();
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-title font-bold">Galeri komponen</h1>
      <p className="mt-1 text-ink-soft">Khusus pengembangan. Pratinjau kerangka: <Link className="font-bold text-primary underline" href="/ui-kit/petugas">petugas</Link> · <Link className="font-bold text-primary underline" href="/ui-kit/admin">admin</Link></p>
      <Showcase />
    </main>
  );
}
