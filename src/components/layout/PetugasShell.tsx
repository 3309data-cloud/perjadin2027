import { cn } from "../ui/cn";

/**
 * Kerangka halaman petugas (mobile-first, satu kolom).
 * `footer` = bilah aksi menempel di bawah (jangkauan ibu jari), mis. [Kembali] [Lanjut].
 */
export function PetugasShell({ children, userSlot, footer }: { children: React.ReactNode; userSlot?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between gap-3 px-4">
          <span className="text-heading font-bold">Laporan Perjadin</span>
          {userSlot}
        </div>
      </header>
      <main className={cn("mx-auto max-w-xl px-4 pt-5", footer ? "pb-32" : "pb-10")}>{children}</main>
      {footer && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-xl gap-3 p-3">{footer}</div>
        </div>
      )}
    </div>
  );
}

/** Bilah aksi menempel di bawah (jangkauan ibu jari) untuk halaman formulir. Menyisakan ruang gulir agar isi tak tertutup. */
export function StickyActions({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden className="h-24" />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl gap-3 p-3">{children}</div>
      </div>
    </>
  );
}
