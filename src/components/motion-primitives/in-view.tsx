"use client";

// Adapted from Motion Primitives (motion-primitives.com, MIT) — InView and AnimatedGroup.
import { motion, useReducedMotion, type Variants } from "motion/react";
import { Children, type ReactNode } from "react";

const EASE = [0.25, 1, 0.5, 1] as const;

export function InView({
  children,
  className,
  delay = 0,
  y = 16,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedGroup({
  children,
  className,
  stagger = 0.07,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  as?: "div" | "ul" | "ol";
}) {
  const reduce = useReducedMotion();
  const container: Variants = { hidden: {}, visible: { transition: { staggerChildren: reduce ? 0 : stagger } } };
  const item: Variants = {
    hidden: reduce ? { opacity: 1 } : { opacity: 0, y: 14 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
  };
  const Tag = motion[as];
  const ItemTag = as === "div" ? motion.div : motion.li;
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      variants={container}
    >
      {Children.map(children, (child) => (
        <ItemTag variants={item} className="h-full">
          {child}
        </ItemTag>
      ))}
    </Tag>
  );
}
