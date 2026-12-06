import { BRAND } from "@/config/brand";
import { cn } from "@/lib/cn";

/** Own logo shape: a solar cell with a quarter-sun. Replace this file to swap the logo. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label={`${BRAND.name} logo`} className={className}>
      <rect x="1" y="1" width="30" height="30" rx="7" fill="#1F5FBF" />
      <path d="M16 1v30M1 16h30" stroke="#0E1B2E" strokeOpacity="0.35" strokeWidth="1.2" />
      <path d="M16 16 L16 1 A15 15 0 0 1 31 16 Z" fill="#F2A516" />
      <circle cx="16" cy="16" r="2.2" fill="#0E1B2E" />
    </svg>
  );
}
export function Wordmark({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={30} />
      <span className={cn("font-display text-xl font-bold tracking-tight", dark ? "text-white" : "text-ink-900")}>{BRAND.name}</span>
    </span>
  );
}
