import Link from "next/link";

/** The mark: a theatre light seen from below, with the record line running through it. */
export function BrandGlyph({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-lg bg-accent text-white ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M3 12h5l1.6-3 2.8 6 1.6-3H21"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Brand({
  compact = false,
  href,
  subtitle,
}: {
  onDark?: boolean;
  compact?: boolean;
  href?: string;
  subtitle?: string;
}) {
  const content = (
    <span className="flex min-w-0 items-center gap-2.5">
      <BrandGlyph />
      {!compact && (
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold leading-tight tracking-[-0.01em] text-ink">
            OpenTheatre
          </span>
          {subtitle && (
            <span className="mt-0.5 block truncate text-xs text-ink-3">{subtitle}</span>
          )}
        </span>
      )}
    </span>
  );

  return href ? (
    <Link href={href} className="inline-flex rounded-lg">
      {content}
    </Link>
  ) : (
    content
  );
}
