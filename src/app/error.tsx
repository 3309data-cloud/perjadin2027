"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-3 px-4 text-center">
      <h1 className="text-title font-bold">Terjadi kesalahan</h1>
      <p className="text-ink-soft">Halaman tidak dapat dimuat. Periksa koneksi internet lalu coba lagi.</p>
      <button type="button" onClick={reset} className="mx-auto mt-2 inline-flex min-h-12 items-center rounded-control bg-primary px-5 font-bold text-white hover:bg-primary-strong">Coba lagi</button>
    </main>
  );
}
