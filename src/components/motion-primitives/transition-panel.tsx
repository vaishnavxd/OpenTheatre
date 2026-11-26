"use client";

// Adapted from Motion Primitives (motion-primitives.com, MIT) — TransitionPanel.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function TransitionPanel({
  activeIndex,
  children,
  className,
}: {
  activeIndex: number;
  children: ReactNode[];
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div className={className}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={activeIndex}
          initial={reduce ? false : { opacity: 0, y: 12, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduce ? undefined : { opacity: 0, y: -8, filter: "blur(4px)" }}
          transition={{ duration: 0.35, ease: [0.25, 1, 0.5, 1] }}
        >
          {children[activeIndex]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
