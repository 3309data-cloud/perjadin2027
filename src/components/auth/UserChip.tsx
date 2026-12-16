import { LogoutButton } from "./LogoutButton";
/** Nama pengguna + tombol Keluar untuk header. Nama dipotong agar muat di HP 360px. */
export function UserChip({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-1">
      <span title={name} className="max-w-[8.5rem] truncate rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-sm font-bold text-primary-strong">{name}</span>
      <LogoutButton />
    </div>
  );
}
