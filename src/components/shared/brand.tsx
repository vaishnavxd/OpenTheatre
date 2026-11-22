import Link from "next/link";
import { cn } from "@/lib/utils";

export function Brand({
  onDark = true,
  compact = false,
  href,
  subtitle = "Operating theatre assistant",
}: {
  onDark?: boolean;
  compact?: boolean;
  href?: string;
  subtitle?: string;
}) {
  const content = (
    <span className="flex min-w-0 items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0059bb] text-white shadow-md shadow-[#0059bb]/20">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
          <path
            d="M12 4v16M4 12h16"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M5.5 12h3l1.8-3.4 2.6 7 1.7-3.6h3.9"
            stroke="#93C5FD"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block truncate font-newsreader text-[17px] font-bold leading-tight tracking-tight text-[#e8e3da]">
            <span className="italic font-light text-[#006670] mr-1">OT</span>Copilot
          </span>
          <span className="block truncate font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#8e8a83] mt-0.5">
            {subtitle}
          </span>
        </span>
      )}
    </span>
  );

  return href ? (
    <Link href={href} className="inline-flex rounded-xl focus-visible:outline-none">
      {content}
    </Link>
  ) : (
    content
  );
}
