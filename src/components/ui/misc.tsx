import { cn, initials } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl bg-surface border border-line px-8 py-14 text-center",
        className,
      )}
    >
      {icon && <div className="mb-2 text-ink-2">{icon}</div>}
      <p className="font-display text-xl text-ink font-semibold">{title}</p>
      {description && <p className="max-w-sm text-xs text-ink-2 leading-relaxed font-sans">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "h-7 w-7 text-[11px]",
    md: "h-9 w-9 text-xs",
    lg: "h-11 w-11 text-sm",
  };
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl bg-elevated border border-line font-mono font-semibold text-accent",
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Separator({ className }: { className?: string }) {
  return <div role="separator" className={cn("h-px w-full bg-line", className)} />;
}

export function SectionTitle({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-center justify-between gap-4", className)}>
      <div>
        <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-ink-2 font-sans">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
