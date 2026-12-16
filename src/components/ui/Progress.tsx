import { cn } from "./cn";

/**
 * Pita ukur untuk progres (khas Perjadin). Jatah ≤ 12 tampil sebagai ruas — jatah 5 = 5 ruas,
 * terisi sesuai laporan terkirim. Lebih besar → batang kontinu berskala 10%.
 * Warna: biru = berjalan, hijau = tuntas, merah = melebihi jatah.
 */
export function Progress({ value, max, label, className }: { value: number; max: number; label: string; className?: string }) {
  const over = max > 0 && value > max;
  const done = max > 0 && value === max;
  const fill = over ? "bg-danger" : done ? "bg-ok" : "bg-primary";
  const segmented = max > 0 && max <= 12;
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;

  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}
      aria-valuetext={`${value} dari ${max}`}
      className={cn("rounded-[5px] border border-line-strong bg-surface p-[3px]", className)}>
      {segmented ? (
        <div className="flex gap-[3px]">
          {Array.from({ length: max }, (_, i) => (
            <span key={i} className={cn("h-3 flex-1 rounded-[2px]", i < value ? fill : "bg-ground")} />
          ))}
        </div>
      ) : (
        <div className="h-3 rounded-[2px] bg-ground"
          style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0, transparent calc(10% - 1px), var(--color-line) calc(10% - 1px), var(--color-line) 10%)" }}>
          <div className={cn("h-full rounded-[2px]", fill)} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
