"use client";

// Adapted from Motion Primitives (motion-primitives.com, MIT) — TextEffect.
// Splits text by word and reveals each piece with a short fade-and-rise.
import { motion, useReducedMotion, type Variants } from "motion/react";

export function TextEffect({
  children,
  as = "p",
  className,
  delay = 0,
  stagger = 0.045,
  per = "word",
}: {
  children: string;
  as?: "h1" | "h2" | "p";
  className?: string;
  delay?: number;
  stagger?: number;
  per?: "word" | "line";
}) {
  const reduce = useReducedMotion();
  const MotionTag = motion[as];
  const segments = per === "line" ? children.split("\n") : children.split(/(\s+)/);

  const container: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: reduce ? 0 : stagger, delayChildren: delay } },
  };
  const item: Variants = {
    hidden: reduce ? { opacity: 1 } : { opacity: 0, y: "0.35em", filter: "blur(4px)" },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { duration: 0.5, ease: [0.25, 1, 0.5, 1] },
    },
  };

  return (
    <MotionTag initial="hidden" animate="visible" variants={container} className={className} aria-label={children}>
      {segments.map((seg, i) =>
        /^\s+$/.test(seg) ? (
          <span key={i} aria-hidden="true">
            {seg}
          </span>
        ) : (
          <motion.span
            key={i}
            variants={item}
            aria-hidden="true"
            className={per === "line" ? "block" : "inline-block whitespace-pre"}
          >
            {seg}
          </motion.span>
        ),
      )}
    </MotionTag>
  );
}
