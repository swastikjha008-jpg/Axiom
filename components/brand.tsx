import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={cn("brand-mark", className)} aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="currentColor" />
      <path d="M6 27 16.3 8.5h4.9L31 27h-5.2l-7.1-13.7L11.1 27H6Z" fill="var(--mark-ink)" />
      <path d="m14 20.6 8.9-1.5 2 3.8-13.1 1.8 2.2-4.1Z" fill="var(--mark-facet)" />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return <Link href="/" className={cn("brand", className)} aria-label="Axiom home"><BrandMark /> <span>Axiom</span></Link>;
}
