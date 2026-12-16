import Link from "next/link";
export const metadata = { title: "Halaman tidak ditemukan" };
export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-3 px-4 text-center">
      <h1 className="text-title font-bold">Halaman tidak ditemukan</h1>
      <p className="text-ink-soft">Alamat yang Anda buka tidak ada, atau halamannya belum dibuat.</p>
      <Link href="/" className="mx-auto mt-2 inline-flex min-h-12 items-center rounded-control bg-primary px-5 font-bold text-white hover:bg-primary-strong">Ke halaman utama</Link>
    </main>
  );
}
