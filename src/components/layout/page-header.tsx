import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  eyebrow,
  meta,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-2 inline-flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-[#006670]" />
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#006670]">
              {eyebrow}
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="text-3xl md:text-4xl font-newsreader italic text-[#e8e3da] font-normal tracking-tight">
            {title}
          </h1>
          {meta}
        </div>
        {description && (
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#8e8a83] font-sans">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
