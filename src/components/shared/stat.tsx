import { cn } from "@/lib/utils";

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
  const tones = {
    navy: "bg-[#0059bb]/15 text-[#60a5fa]",
    teal: "bg-[#006670]/20 text-[#2dd4bf]",
    warning: "bg-[#f59e0b]/15 text-[#fbbf24]",
    danger: "bg-[#f26a4b]/15 text-[#f26a4b]",
    success: "bg-[#10b981]/15 text-[#34d399]",
  };

  return (
    <div
      className={cn(
        "rounded-2xl bg-[#18191d] border border-[#28292e] p-6 transition-colors hover:border-[#383a42]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">{label}</p>
        {icon && (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl", tones[tone])}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 font-newsreader italic text-3xl lg:text-4xl leading-tight tracking-tight tabular-nums text-[#e8e3da] font-normal">
        {value}
      </p>
      {hint && <div className="mt-2 text-xs text-[#8e8a83] font-sans">{hint}</div>}
    </div>
  );
}
