import { cn } from "@/lib/utils";
import { AppIcon, type AppIconColor } from "@/components/shared/app-icon";

export function Stat({
  label,
  value,
  hint,
  icon,
  tone = "navy",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "navy" | "teal" | "warning" | "danger" | "success";
  className?: string;
}) {
  const tones: Record<string, AppIconColor> = {
    navy: "blue",
    teal: "teal",
    warning: "orange",
    danger: "red",
    success: "green",
  };

  return (
    <div
      className={cn(
        "rounded-xl bg-surface border border-line p-5 transition-colors hover:border-line-strong",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-2">{label}</p>
        {icon && (
          <AppIcon color={tones[tone]}>{icon}</AppIcon>
        )}
      </div>
      <p className="mt-3 font-display text-3xl leading-none tabular-nums text-ink font-medium">
        {value}
      </p>
      {hint && <div className="mt-2 text-xs text-ink-2 font-sans">{hint}</div>}
    </div>
  );
}
