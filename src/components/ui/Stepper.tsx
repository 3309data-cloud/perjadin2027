import { cn } from "./cn";

/** Langkah berurutan (form laporan). Ringkas di HP; ruas yang sudah dilewati bisa diketuk bila `onSelect` diberikan. */
export function Stepper({ steps, current, onSelect }: { steps: string[]; current: number; onSelect?: (index: number) => void }) {
  return (
    <nav aria-label="Langkah pengisian">
      <p className="mb-2 text-[0.9375rem]">
        <span className="text-ink-soft">Langkah {current + 1} dari {steps.length}</span>
        <span className="mx-1.5 text-line-strong" aria-hidden>|</span>
        <span className="font-bold">{steps[current]}</span>
      </p>
      <ol className="flex gap-1.5">
        {steps.map((name, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          const bar = cn("block h-2 w-full rounded-full", state === "todo" ? "bg-line" : "bg-primary", state === "done" && "opacity-60");
          return (
            <li key={name} className="flex-1" aria-current={state === "current" ? "step" : undefined}>
              {onSelect && state === "done" ? (
                <button type="button" onClick={() => onSelect(i)} aria-label={`Kembali ke langkah ${i + 1}: ${name}`} className="block w-full py-2"><span className={bar} /></button>
              ) : (
                <span className="block py-2" title={name}><span className={bar} /></span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
