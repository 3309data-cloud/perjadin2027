import { cn } from "./cn";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-strong",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-primary-soft",
  ghost: "text-primary hover:bg-primary-soft",
  danger: "bg-danger text-white hover:bg-danger-strong",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "md" | "sm";
  loading?: boolean;
  full?: boolean;
}

/** Tombol. `type` default "button" agar tidak tak sengaja mengirim form. Target sentuh ≥ 44px. */
export function Button({ variant = "primary", size = "md", loading, full, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-control font-bold transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" ? "min-h-12 px-5 text-base" : "min-h-11 px-3.5 text-[0.9375rem]",
        VARIANT[variant], full && "w-full", className)}
      {...rest}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}
