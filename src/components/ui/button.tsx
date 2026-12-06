"use client";
import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "amber";
const V: Record<Variant, string> = {
  primary: "bg-signal text-white hover:bg-signal-dark disabled:bg-line-strong disabled:text-white",
  secondary: "bg-surface text-text border border-line-strong hover:bg-paper disabled:text-muted disabled:bg-paper",
  ghost: "text-text hover:bg-neutral-soft disabled:text-muted",
  danger: "bg-bad text-white hover:bg-[#8f1d17] disabled:bg-line-strong",
  amber: "bg-sun text-ink-950 hover:bg-[#e0970d] disabled:bg-line-strong",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
  loading?: boolean;
}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, className, children, disabled, type = "button", ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:cursor-not-allowed",
        size === "md" ? "min-h-11 px-4 text-sm" : "min-h-11 px-3 text-sm md:min-h-9",
        V[variant], className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});
