"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XOctagon } from "lucide-react";
import { errorMessage } from "@/lib/client/api";
import { cn } from "./cn";

type ToastTone = "info" | "ok" | "warn" | "danger";
interface Item { id: number; tone: ToastTone; message: string }
export interface ToastApi {
  success(message: string): void;
  info(message: string): void;
  warn(message: string): void;
  /** Terima ApiError / Error / string: pesan ApiError sudah berbahasa Indonesia; selain itu pakai `fallback`. */
  error(e: unknown, fallback?: string): void;
}
interface Internals { items: Item[]; dismiss(id: number): void; registerModal(): () => void }

const MS: Record<ToastTone, number> = { ok: 4000, info: 4000, warn: 7000, danger: 9000 };
const LOOK = {
  info: { cls: "border-primary/30 bg-primary-soft text-primary-strong", Icon: Info },
  ok: { cls: "border-ok/30 bg-ok-soft text-ok", Icon: CheckCircle2 },
  warn: { cls: "border-warn/40 bg-warn-soft text-warn", Icon: AlertTriangle },
  danger: { cls: "border-danger/30 bg-danger-soft text-danger", Icon: XOctagon },
} as const;

const ApiCtx = createContext<ToastApi | null>(null);
const InternalsCtx = createContext<Internals | null>(null);

export function useToast(): ToastApi {
  const c = useContext(ApiCtx);
  if (!c) throw new Error("useToast harus dipakai di dalam <ToastProvider>");
  return c;
}

/**
 * Daftar toast yang sedang tampil. Dirender di dua tempat yang bergantian:
 * di halaman (normal) atau di DALAM <dialog> modal yang terbuka — dokumen di luar dialog modal bersifat inert,
 * sehingga toast di luarnya tak bisa diklik dan tak dibacakan pembaca layar.
 */
export function ToastViewport() {
  const c = useContext(InternalsCtx);
  if (!c || c.items.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.75rem)] z-[60]">
      <div className="mx-auto flex max-w-md flex-col gap-2 px-4">
        {c.items.map(({ id, tone, message }) => {
          const { cls, Icon } = LOOK[tone];
          return (
            <div key={id} role={tone === "danger" || tone === "warn" ? "alert" : "status"}
              className={cn("pointer-events-auto flex animate-[toast-in_160ms_ease-out] items-start gap-3 rounded-surface border py-3 pl-3.5 pr-1.5 shadow-[0_8px_24px_-8px_rgb(23_38_31/0.4)]", cls)}>
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
              <p className="min-w-0 flex-1 py-0.5 text-[0.9375rem] font-bold text-ink">{message}</p>
              <button type="button" onClick={() => c.dismiss(id)} aria-label="Tutup pemberitahuan"
                className="-my-1 grid size-11 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-ink/10"><X aria-hidden className="size-5" /></button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Dipanggil <Dialog>: selama `open`, toast pindah ke dalam dialog (viewport halaman disembunyikan agar tak ganda). */
export function useModalToastHost(open: boolean) {
  const c = useContext(InternalsCtx);
  const register = c?.registerModal;
  useEffect(() => (open && register ? register() : undefined), [open, register]);
}

/** Pemberitahuan singkat. Maks 3 tampil; pesan sama tidak ditumpuk. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const [modals, setModals] = useState(0);
  const itemsRef = useRef<Item[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const seq = useRef(0);

  const commit = useCallback((next: Item[]) => { itemsRef.current = next; setItems(next); }, []);
  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    commit(itemsRef.current.filter((i) => i.id !== id));
  }, [commit]);

  const push = useCallback((tone: ToastTone, message: string) => {
    const dup = itemsRef.current.find((i) => i.tone === tone && i.message === message);
    const id = dup ? dup.id : ++seq.current;
    if (!dup) commit([...itemsRef.current, { id, tone, message }].slice(-3));
    clearTimeout(timers.current.get(id));
    timers.current.set(id, setTimeout(() => dismiss(id), MS[tone]));
  }, [commit, dismiss]);

  useEffect(() => { const t = timers.current; return () => t.forEach(clearTimeout); }, []);

  const api = useMemo<ToastApi>(() => ({
    success: (m) => push("ok", m),
    info: (m) => push("info", m),
    warn: (m) => push("warn", m),
    error: (e, fallback) => push("danger", typeof e === "string" ? e : errorMessage(e, fallback)),
  }), [push]);

  const registerModal = useCallback(() => { setModals((n) => n + 1); return () => setModals((n) => n - 1); }, []);
  const internals = useMemo<Internals>(() => ({ items, dismiss, registerModal }), [items, dismiss, registerModal]);

  return (
    <ApiCtx.Provider value={api}>
      <InternalsCtx.Provider value={internals}>
        {children}
        {modals === 0 && <ToastViewport />}
      </InternalsCtx.Provider>
    </ApiCtx.Provider>
  );
}
