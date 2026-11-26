"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Moves between the screens of one case. Scrolls sideways on a phone instead of wrapping. */
export function ScreenMenu({ caseId, className }: { caseId: string; className?: string }) {
  const pathname = usePathname();
  const items = [
    { label: "Console", href: "/dashboard" },
    { label: "Case prep", href: `/planning/${caseId}` },
    { label: "Wall display", href: `/theatre/${caseId}/display` },
    { label: "Nurse phone", href: `/theatre/${caseId}/nurse` },
    { label: "Talk", href: `/theatre/${caseId}/talk` },
    { label: "Camera", href: `/theatre/${caseId}/camera` },
    { label: "Notes", href: `/documentation/${caseId}` },
  ];
  return (
    <nav aria-label="Case screens" className={cn("-mx-4 overflow-x-auto px-4", className)}>
      <ul className="flex w-max gap-1 rounded-xl border border-line bg-surface p-1">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                suppressHydrationWarning
                className={cn(
                  "flex h-10 items-center rounded-lg px-4 text-[13px] whitespace-nowrap transition-colors",
                  active ? "bg-elevated font-medium text-ink" : "text-ink-2 hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
