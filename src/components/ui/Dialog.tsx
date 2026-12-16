"use client";
import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { ToastViewport, useModalToastHost } from "./Toast";

/** Dialog modal memakai elemen <dialog> bawaan: fokus terkunci, Esc menutup, ketuk latar menutup. */
export function Dialog({ open, onClose, title, children, footer, size = "md" }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; size?: "md" | "lg" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useModalToastHost(open);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-labelledby={titleId}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${size === "lg" ? "max-w-2xl" : "max-w-md"} rounded-surface border border-line bg-surface p-0 text-ink backdrop:bg-ink/55`}>
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-heading font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="-m-2 grid size-11 place-items-center rounded-control text-ink-soft hover:bg-ground"><X aria-hidden className="size-5" /></button>
        </div>
        <div className="mt-3">{children}</div>
        {footer && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
      {open && <ToastViewport />}
    </dialog>
  );
}
