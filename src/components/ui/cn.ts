/** Gabungkan class. Catatan: tanpa tailwind-merge → `className` dari luar hanya untuk tata letak (margin/lebar), bukan menimpa warna/ukuran komponen. */
export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}
