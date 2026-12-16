"use client";
import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "./cn";

interface ShellProps { label: string; hint?: string; error?: string; required?: boolean; className?: string }

function FieldShell({ id, label, hint, error, required, className, children }: ShellProps & { id: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-bold">
        {label}{required && <span className="text-danger" aria-hidden> *</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-d`} className="mt-1.5 text-sm text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-d`} role="alert" className="mt-1.5 text-sm font-bold text-danger">{error}</p>}
    </div>
  );
}

const CONTROL =
  "w-full rounded-control border border-line-strong bg-surface px-3.5 text-base text-ink placeholder:text-ink-soft/70 " +
  "disabled:bg-ground disabled:text-ink-soft aria-[invalid=true]:border-danger aria-[invalid=true]:border-2";

type InputProps = ShellProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, "className">;
export function Input({ label, hint, error, required, className, ...rest }: InputProps) {
  const id = useId();
  return (
    <FieldShell {...{ id, label, hint, error, required, className }}>
      <input id={id} required={required} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${id}-d` : undefined}
        className={cn(CONTROL, "min-h-12")} {...rest} />
    </FieldShell>
  );
}

type TextareaProps = ShellProps & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className">;
export function Textarea({ label, hint, error, required, className, rows = 4, ...rest }: TextareaProps) {
  const id = useId();
  return (
    <FieldShell {...{ id, label, hint, error, required, className }}>
      <textarea id={id} rows={rows} required={required} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${id}-d` : undefined}
        className={cn(CONTROL, "py-3 leading-relaxed")} {...rest} />
    </FieldShell>
  );
}

type SelectProps = ShellProps & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "className"> & { placeholder?: string | false };
/** Select bawaan browser (picker native di HP), diberi panah kustom. Nilai "" = belum memilih (opsi placeholder nonaktif).
 *  Untuk filter yang punya opsi "Semua" sendiri, pakai `placeholder={false}` agar tak ada opsi kosong ganda. */
export function Select({ label, hint, error, required, className, placeholder = "Pilih…", children, ...rest }: SelectProps) {
  const id = useId();
  return (
    <FieldShell {...{ id, label, hint, error, required, className }}>
      <div className="relative">
        <select id={id} required={required} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${id}-d` : undefined}
          className={cn(CONTROL, "min-h-12 appearance-none pr-10")} {...rest}>
          {placeholder !== false && <option value="" disabled>{placeholder}</option>}
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" />
      </div>
    </FieldShell>
  );
}

type CheckboxProps = { label: string; hint?: string; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "type">;
/** Kotak centang dengan target sentuh besar (seluruh baris bisa diketuk). */
export function Checkbox({ label, hint, className, ...rest }: CheckboxProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="flex min-h-12 cursor-pointer items-start gap-3 py-2">
        <input id={id} type="checkbox" aria-describedby={hint ? `${id}-d` : undefined} className="mt-0.5 size-6 shrink-0 accent-primary" {...rest} />
        <span><span className="font-bold">{label}</span>{hint && <span id={`${id}-d`} className="block text-sm text-ink-soft">{hint}</span>}</span>
      </label>
    </div>
  );
}
