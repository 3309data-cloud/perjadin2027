import { AlertTriangle, CheckCircle2, Info, XOctagon } from "lucide-react";
import { cn } from "./cn";
import type { Tone } from "./Badge";

const MAP = {
  info: { cls: "border-primary/30 bg-primary-soft text-primary-strong", Icon: Info },
  ok: { cls: "border-ok/30 bg-ok-soft text-ok", Icon: CheckCircle2 },
  warn: { cls: "border-warn/40 bg-warn-soft text-warn", Icon: AlertTriangle },
  danger: { cls: "border-danger/30 bg-danger-soft text-danger", Icon: XOctagon },
} as const;

/** Pesan di dalam halaman (peringatan duplikat, jatah, galat). `action` = tombol/tautan tindak lanjut. */
export function Alert({ tone = "info", title, children, action }: { tone?: Exclude<Tone, "neutral">; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  const { cls, Icon } = MAP[tone];
  return (
    <div role={tone === "danger" || tone === "warn" ? "alert" : "status"} className={cn("flex gap-3 rounded-surface border p-4", cls)}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        {children && <div className="mt-1 text-[0.9375rem] text-ink">{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
