import { cn } from "./cn";
export type Tone = "neutral" | "info" | "ok" | "warn" | "danger";
const TONE: Record<Tone, string> = {
  neutral: "bg-ground text-ink-soft border-line",
  info: "bg-primary-soft text-primary-strong border-primary/25",
  ok: "bg-ok-soft text-ok border-ok/25",
  warn: "bg-warn-soft text-warn border-warn/30",
  danger: "bg-danger-soft text-danger border-danger/25",
};
/** Label status singkat. Warna selalu disertai teks (tidak mengandalkan warna saja). */
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-bold whitespace-nowrap", TONE[tone])}>{children}</span>;
}
