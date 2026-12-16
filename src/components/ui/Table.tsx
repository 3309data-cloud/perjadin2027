import { cn } from "./cn";
/** Tabel data. Menggulir ke samping di layar sempit (kontainer sendiri, halaman tidak ikut bergeser). */
export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-surface border border-line bg-surface", className)}>
      <table className={
        "w-full min-w-[36rem] border-collapse text-left text-[0.9375rem] " +
        "[&_th]:border-b [&_th]:border-line-strong [&_th]:bg-ground [&_th]:px-4 [&_th]:py-3 [&_th]:font-bold " +
        "[&_td]:border-b [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_tr:last-child_td]:border-b-0"}>
        {children}
      </table>
    </div>
  );
}
