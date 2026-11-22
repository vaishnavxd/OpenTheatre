import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "neutral"
  | "navy"
  | "teal"
  | "success"
  | "warning"
  | "danger"
  | "outline";

const variants: Record<BadgeVariant, string> = {
  neutral: "bg-[#1f2026] text-[#8e8a83] border border-[#28292e]",
  navy: "bg-[#0059bb]/15 text-[#60a5fa] border border-[#0059bb]/30",
  teal: "bg-[#006670]/20 text-[#2dd4bf] border border-[#006670]/40",
  success: "bg-[#10b981]/15 text-[#34d399] border border-[#10b981]/30",
  warning: "bg-[#f59e0b]/15 text-[#fbbf24] border border-[#f59e0b]/30",
  danger: "bg-[#f26a4b]/15 text-[#f26a4b] border border-[#f26a4b]/35",
  outline: "border border-[#28292e] bg-transparent text-[#8e8a83]",
};

export interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Badge({ variant = "neutral", dot = false, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] leading-tight whitespace-nowrap",
        variants[variant],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}
