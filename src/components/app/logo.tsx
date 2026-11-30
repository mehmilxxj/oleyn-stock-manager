import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-primary" />
      <path
        d="M32 13 15 22.5v19L32 51l17-9.5v-19L32 13ZM15 22.5 32 32l17-9.5M32 32v19"
        fill="none"
        strokeWidth="4"
        strokeLinejoin="round"
        className="stroke-primary-foreground"
      />
      <circle cx="46" cy="46" r="9" strokeWidth="3" className="fill-success stroke-primary" />
    </svg>
  );
}
