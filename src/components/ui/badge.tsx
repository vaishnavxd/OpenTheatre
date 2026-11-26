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
  neutral: "bg-elevated text-ink-2 border border-line",
  navy: "bg-accent/15 text-accent-ink border border-accent/30",
  teal: "bg-transparent text-accent-ink border border-accent/40",
  success: "bg-ok/15 text-ok-ink border border-ok/30",
  warning: "bg-warn/15 text-warn-ink border border-warn/30",
  danger: "bg-critical/15 text-[#ff8a80] border border-critical/35",
  outline: "border border-line bg-transparent text-ink-2",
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
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium leading-5 whitespace-nowrap",
        variants[variant],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}
