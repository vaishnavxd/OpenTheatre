"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Brand } from "@/components/shared/brand";

const LINKS = [
  ["Problem", "#problem"],
  ["How it works", "#workflow"],
  ["Capabilities", "#capabilities"],
  ["Principles", "#principles"],
] as const;

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-200 ${
        scrolled ? "border-line bg-canvas/90 backdrop-blur-md" : "border-transparent bg-canvas/0"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-[1240px] items-center gap-8 px-4 sm:px-6" aria-label="Main">
        <Brand href="/" />
        <ul className="hidden items-center gap-6 text-sm text-ink-2 md:flex">
          {LINKS.map(([label, href]) => (
            <li key={href}>
              <a href={href} className="transition-colors hover:text-ink">
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/login"
            className="hidden h-9 items-center rounded-lg px-3 text-sm text-ink-2 transition-colors hover:text-ink sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center rounded-lg bg-accent px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Open console
          </Link>
        </div>
      </nav>
    </header>
  );
}
