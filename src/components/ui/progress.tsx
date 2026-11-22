import { cn } from "@/lib/utils";

export function Progress({
  value,
  className,
  tone = "teal",
  label,
}: {
  value: number;
  className?: string;
  tone?: "teal" | "navy" | "warning" | "danger";
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const tones = {
    teal: "bg-[#006670]",
    navy: "bg-[#0059bb]",
    warning: "bg-[#f59e0b]",
    danger: "bg-[#f26a4b]",
  };
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-[#28292e]", className)}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-300 ease-out", tones[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
