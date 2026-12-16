import { cn } from "./cn";
/** Permukaan konten. Pakai seperlunya: kelompokkan isi yang memang satu kesatuan, bukan semua blok. */
export function Card({ children, className, as: Tag = "section" }: { children: React.ReactNode; className?: string; as?: "section" | "div" | "li" | "article" }) {
  return <Tag className={cn("rounded-surface border border-line bg-surface p-4 sm:p-5", className)}>{children}</Tag>;
}
