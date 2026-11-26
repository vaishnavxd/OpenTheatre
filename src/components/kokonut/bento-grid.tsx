"use client";

// Adapted from Kokonut UI (kokonutui.com, MIT) — Bento Grid.
// Flat surfaces, one accent, a visual slot per tile; no gradients or glows.
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export interface BentoItem {
  title: string;
  description: string;
  meta?: string;
  icon?: ReactNode;
  visual?: ReactNode;
  className?: string;
}

export function BentoGrid({ items }: { items: BentoItem[] }) {
  const reduce = useReducedMotion();
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
      {items.map((item, i) => (
        <motion.article
          key={item.title}
          initial={reduce ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ duration: 0.55, ease: [0.25, 1, 0.5, 1], delay: (i % 3) * 0.06 }}
          className={`group flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors duration-200 hover:border-line-strong ${
            item.className ?? "md:col-span-2"
          }`}
        >
          {item.visual && (
            <div className="relative min-h-[148px] flex-1 border-b border-line bg-inset p-4">{item.visual}</div>
          )}
          <div className="p-5">
            {item.meta && <p className="mb-2 font-mono text-[11px] text-ink-3">{item.meta}</p>}
            <h3 className="flex items-center gap-2.5 text-[15px] font-semibold text-ink">
              {item.icon}
              {item.title}
            </h3>
            <p className="mt-1.5 max-w-[52ch] text-sm leading-relaxed text-ink-2">{item.description}</p>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
